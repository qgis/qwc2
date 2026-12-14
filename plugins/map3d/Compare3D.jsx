/**
 * Copyright Sourcepole AG
 * All rights reserved.
 *
 * This source code is licensed under the BSD-style license found in the
 * LICENSE file in the root directory of this source tree.
 */

import React from 'react';
import {connect} from 'react-redux';

import PropTypes from 'prop-types';
import {Group, Plane, Raycaster, Vector2, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader';

import {setCurrentTask} from '../../actions/task';
import Icon from '../../components/Icon';
import ObjectTree3D from '../../components/map3d/ObjectTree3D';
import MessageBar from '../../components/MessageBar';
import SideBar from '../../components/SideBar';
import Button from '../../components/widgets/Button';
import NumberInput from '../../components/widgets/NumberInput';
import arrowModel from '../../resources/arrow.glb';
import LocaleUtils from '../../utils/LocaleUtils';
import {ToggleSet} from '../../utils/MiscUtils';

import './style/Compare3D.css';


/**
 * Split-screen and compare objects in the 3D map.
 */
class Compare3D extends React.Component {
    static propTypes = {
        active: PropTypes.bool,
        /** Scale factor for the arrow size. */
        arrowScale: PropTypes.number,
        sceneContext: PropTypes.object,
        setCurrentTask: PropTypes.func
    };
    static defaultProps = {
        arrowScale: 1
    };
    state = {
        enabled: false,
        leftClippedObjects: new ToggleSet(),
        rightClippedObjects: new ToggleSet(),
        planeX: 0,
        planeY: 0,
        planeA: 0
    };
    componentDidMount() {
        const loader = new GLTFLoader();
        loader.load(arrowModel, (gltf) => {
            gltf.scene.traverse((object) => {
                if (object.isMesh) {
                    object.material.depthTest = false;  // Ignores depth buffer
                    object.material.depthWrite = false; // Prevents modifying depth buffer
                }
            });
            gltf.scene.renderOrder = 9999999; // Ensures it is rendered last

            const leftArrow = gltf.scene.clone();
            const s = this.props.arrowScale;
            leftArrow.position.y = -4 * s;
            leftArrow.rotation.z = - 0.5 * Math.PI;
            leftArrow.scale.set(s, s, s);
            const rightArrow = gltf.scene.clone();
            rightArrow.position.y = 4 * s;
            rightArrow.rotation.z = 0.5 * Math.PI;
            rightArrow.scale.set(s, s, s);
            this.arrows = new Group();
            this.arrows.add(leftArrow);
            this.arrows.add(rightArrow);
        });
    }
    componentWillUnmount() {
        this.clearClippingPlane();
        if (this.arrows) {
            this.arrows.traverse(obj => obj.dispose?.());
        }
    }
    componentDidUpdate(prevProps, prevState) {
        if (this.state.enabled && this.props.active && !prevProps.active) {
            this.enableArrows();
        } else if (this.state.enabled && !this.props.active && prevProps.active) {
            this.disableArrows();
        }
        if (this.state.enabled && this.state !== prevState) {
            if (this.props.active && !prevState.enabled) {
                this.enableArrows();
            }
            // Recompute clipping plane
            this.updateClippingPlane();
        } else if (!this.state.enabled && prevState.enabled) {
            this.clearClippingPlane();
        }
        if (this.props.sceneContext.objectTree !== prevProps.sceneContext.objectTree) {
            const availableObjects = [...Object.keys(this.props.sceneContext.objectTree), "__terrain"];
            this.setState(state => ({
                leftClippedObjects: state.leftClippedObjects.filtered(objectId => objectId in availableObjects),
                rightClippedObjects: state.rightClippedObjects.filtered(objectId => objectId in availableObjects)
            }));
        }
    }
    updateClippingPlane = () => {
        const point = new Vector3(this.state.planeX, this.state.planeY, 0);
        const alpha = this.state.planeA / 180 * Math.PI;
        const normal = new Vector3(Math.sin(alpha), Math.cos(alpha), 0);
        const leftPlane = new Plane();
        const rightPlane = new Plane();
        leftPlane.setFromNormalAndCoplanarPoint(normal, point);
        rightPlane.setFromNormalAndCoplanarPoint(normal.multiplyScalar(-1), point);
        const availableObjects = [...Object.keys(this.props.sceneContext.objectTree), "__terrain"];
        availableObjects.forEach(objectId => {
            const planes = [];
            if (this.state.leftClippedObjects.has(objectId)) {
                planes.push(leftPlane);
            }
            if (this.state.rightClippedObjects.has(objectId)) {
                planes.push(rightPlane);
            }
            if (objectId === "__terrain") {
                this.props.sceneContext.map.clippingPlanes = planes;
            } else {
                const object = this.props.sceneContext.getSceneObject(objectId);
                if (object) {
                    object.clippingPlanes = planes;
                    object.traverse(child => {
                        if (child.material) {
                            child.material.clippingPlanes = planes;
                            child.material.clipShadows = true;
                        }
                    });
                }
            }
        });
        this.props.sceneContext.scene.notifyChange();
        this.positionArrows(this.state.planeX, this.state.planeY, this.state.planeA);
    };
    clearClippingPlane = () => {
        const availableObjects = [...Object.keys(this.props.sceneContext.objectTree), "__terrain"];
        availableObjects.forEach(objectId => {
            if (objectId === "__terrain") {
                this.props.sceneContext.map.clippingPlanes = [];
            } else {
                const object = this.props.sceneContext.getSceneObject(objectId);
                if (object) {
                    object.clippingPlanes = [];
                    object.traverse(child => {
                        if (child.material) {
                            child.material.clippingPlanes = [];
                            child.material.clipShadows = false;
                        }
                    });
                }
            }
        });
        if (this.props.active) {
            this.disableArrows();
        }
        this.props.sceneContext.scene.notifyChange();
    };
    enableArrows = () => {
        this.props.sceneContext.addSceneObject("__compareArrows", this.arrows);
        this.props.sceneContext.eventDispatcher.addEventListener('cameraChanged', this.centerArrowsInView);

        const renderer = this.props.sceneContext.scene.renderer;
        renderer.domElement.addEventListener("pointerdown", this.dragArrows);
        this.centerArrowsInView();
    };
    disableArrows = () => {
        this.props.sceneContext.eventDispatcher.removeEventListener('cameraChanged', this.centerArrowsInView);
        this.props.sceneContext.removeSceneObject("__compareArrows");
        this.props.sceneContext.scene.renderer.domElement.removeEventListener("pointerdown", this.dragArrows);
    };
    dragArrows = (ev) => {
        const mousePos = (event) => {
            const rect = event.target.getBoundingClientRect();
            const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            return new Vector2(x, y);
        };
        const camera = this.props.sceneContext.scene.view.camera;
        const raycaster = new Raycaster();
        raycaster.setFromCamera(mousePos(ev), camera);
        const intersects = raycaster.intersectObject(this.arrows).length > 0;
        if (!intersects) {
            return;
        }
        const plane = new Plane().setFromNormalAndCoplanarPoint(new Vector3(0, 0, 1), this.arrows.position);
        const startPos = raycaster.ray.intersectPlane(plane, new Vector3());
        const planePos = new Vector2(this.state.planeX, this.state.planeY);
        const alpha = this.state.planeA / 180 * Math.PI;
        const planeNormal = new Vector3(Math.sin(alpha), Math.cos(alpha), 0);
        const moveArrows = (event) => {
            raycaster.setFromCamera(mousePos(event), camera);
            plane.setFromNormalAndCoplanarPoint(new Vector3(0, 0, 1), this.arrows.position);
            const pos = raycaster.ray.intersectPlane(plane, new Vector3());
            const delta = planeNormal.clone().multiplyScalar(
                new Vector3().copy(pos.sub(startPos)).dot(planeNormal)
            );
            this.setState({planeX: planePos.x + delta.x, planeY: planePos.y + delta.y});
            this.positionArrows(planePos.x + delta.x, planePos.y + delta.y, this.state.planeA);
        };
        this.props.sceneContext.scene.view.controls.enabled = false;
        ev.view.addEventListener("pointermove", moveArrows);
        ev.view.addEventListener("pointerup", () => {
            this.props.sceneContext.scene.view.controls.enabled = true;
            ev.view.removeEventListener("pointermove", moveArrows);
        }, {once: true});
    };
    centerArrowsInView = () => {
        const inter = this.props.sceneContext.getSceneIntersection(0, 0);
        const center = inter?.point ?? this.props.sceneContext.scene.view.controls.target.clone();
        const alpha = this.state.planeA / 180 * Math.PI;
        const dir = new Vector3(Math.cos(alpha), -Math.sin(alpha), 0);
        const curPos = new Vector3(this.state.planeX, this.state.planeY, 0);
        const newPos = curPos.add(dir.multiplyScalar(center.sub(curPos).dot(dir)));
        this.setState({planeX: newPos.x, planeY: newPos.y});
        this.positionArrows(newPos.x, newPos.y, this.state.planeA);
    };
    positionArrows = (x, y, alpha) => {
        const target = new Vector3(x, y, 0);
        const distance = this.props.sceneContext.scene.view.camera.position.distanceTo(target);
        const scale = Math.max(1, distance / 200);
        const z = this.props.sceneContext.getTerrainHeightFromMap([x, y]) ?? 0;

        this.arrows.position.x = target.x;
        this.arrows.position.y = target.y;
        this.arrows.position.z = z;
        this.arrows.rotation.z = -alpha / 180 * Math.PI;
        this.arrows.scale.set(scale, scale, scale);
        this.arrows.updateMatrixWorld();
    };
    render() {
        return [
            (
                <SideBar icon="layers" id="Compare3D" key="SideBar"
                    title={LocaleUtils.tr("appmenu.items.Compare3D")}
                    width="20em"
                >
                    {() => ({
                        body: this.renderBody()
                    })}
                </SideBar>
            ),
            this.state.enabled ? (
                <MessageBar key="MessageBar">
                    <div role="body">
                        {LocaleUtils.tr("compare3d.info_message")}&nbsp;
                        <Button onClick={() => this.props.setCurrentTask("Compare3D")}>
                            {LocaleUtils.tr("compare3d.modify")}
                        </Button>
                    </div>
                </MessageBar>
            ) : null
        ];
    }
    renderBody = () => {
        return (
            <div className="compare3d-body" role="body">
                <div className="compare3d-title" onClick={this.toggleCompare}>
                    <Icon icon={this.state.enabled ? "checked" : "unchecked"} />
                    <span>{LocaleUtils.tr("compare3d.compare_objects")}</span>
                </div>
                <div className="compare3d-objects">
                    <ObjectTree3D
                        defaultChecked disabled={!this.state.enabled} objectCheckState={this.state.leftClippedObjects}
                        sceneContext={this.props.sceneContext} toggleObject={this.toggleLeftObject}
                    />
                    <ObjectTree3D
                        defaultChecked disabled={!this.state.enabled} objectCheckState={this.state.rightClippedObjects}
                        sceneContext={this.props.sceneContext} toggleObject={this.toggleRightObject}
                    />
                </div>
                <div className="compare3d-title">{LocaleUtils.tr("compare3d.clipplane")}</div>
                <table className="compare3d-planeconfig">
                    <tbody>
                        <tr>
                            <td>x</td>
                            <td><NumberInput disabled={!this.state.enabled} onChange={x => this.setState({planeX: x})} value={this.state.planeX}/></td>
                        </tr>
                        <tr>
                            <td>y</td>
                            <td><NumberInput disabled={!this.state.enabled} onChange={y => this.setState({planeY: y})} value={this.state.planeY}/></td>
                        </tr>
                        <tr>
                            <td>&#945;</td>
                            <td><NumberInput disabled={!this.state.enabled} onChange={a => this.setState({planeA: a})} suffix="°" value={this.state.planeA} /></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        );
    };
    toggleCompare = () => {
        this.setState(state => {
            const newState = {enabled: !state.enabled};
            if (newState.enabled) {
                // Position plane in current view
                let sceneTarget;
                const intersection = this.props.sceneContext.getSceneIntersection(0, 0);
                if (intersection) {
                    sceneTarget = intersection.point;
                } else {
                    sceneTarget = this.props.sceneContext.scene.view.controls.target.clone();
                    sceneTarget.z = this.props.sceneContext.getTerrainHeightFromMap([
                        sceneTarget.x, sceneTarget.y
                    ]) ?? 0 + 2;
                }
                newState.planeX = sceneTarget.x;
                newState.planeY = sceneTarget.y;
                newState.planeA = -this.props.sceneContext.scene.view.controls.getAzimuthalAngle() / Math.PI * 180 + 90;
            }
            return newState;
        });
    };
    toggleLeftObject = (groupId, newState) => {
        this.setState(state => ({
            leftClippedObjects: state.leftClippedObjects.set(groupId, newState)
        }));
    };
    toggleRightObject = (groupId, newState) => {
        this.setState(state => ({
            rightClippedObjects: state.rightClippedObjects.set(groupId, newState)
        }));
    };
}

export default connect(state => ({
    active: state.task.id === "Compare3D"
}), {
    setCurrentTask: setCurrentTask
})(Compare3D);
