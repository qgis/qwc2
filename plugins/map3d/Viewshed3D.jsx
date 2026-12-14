/**
 * Copyright Sourcepole AG
 * All rights reserved.
 *
 * This source code is licensed under the BSD-style license found in the
 * LICENSE file in the root directory of this source tree.
 */

import React from 'react';

import {DEFAULT_MAP_SEGMENTS} from '@giro3d/giro3d/core/TerrainOptions';
import Viewshed, {ViewshedMode} from '@giro3d/giro3d/interactions/Viewshed';
import PropTypes from 'prop-types';
import {Color, Mesh, MeshStandardMaterial, SphereGeometry, Vector3, Vector4} from 'three';
import {TransformControls} from 'three/addons/controls/TransformControls';

import Icon from '../../components/Icon';
import SideBar from '../../components/SideBar';
import Button from '../../components/widgets/Button';
import ColorButton from '../../components/widgets/ColorButton';
import MenuButton from '../../components/widgets/MenuButton';
import NumberInput from '../../components/widgets/NumberInput';
import ToggleSwitch from '../../components/widgets/ToggleSwitch';
import CoordinatesUtils from '../../utils/CoordinatesUtils';
import LocaleUtils from '../../utils/LocaleUtils';

import './style/Viewshed3D.css';

/**
 * Compute 3D viewsheds.
 */
export default class Viewshed3D extends React.Component {
    static propTypes = {
        sceneContext: PropTypes.object
    };
    state = {
        mode: 'off',
        panelVisible: false,
        maxDistance: 1000,
        textureSize: 2048,
        observerPos: {x: 0, y: 0, z: 0},
        observerDir: {x: 0, y: 1, z: 0},
        relHeight: 0,
        zMode: 'terrain',
        visibleColor: [51, 255, 51, 0.75],
        occludedColor: [255, 51, 51, 0.75],
        terrain: false,
        bias: 2,
        mapResolution: DEFAULT_MAP_SEGMENTS,
        gizmoVisible: true
    };
    constructor(props) {
        super(props);
        this.viewshed = null;
        this.observerMesh = null;
        this.transformControls = null;
        this.clickState = 'set';
    }
    componentDidMount() {
        this.props.sceneContext.scene.viewport.addEventListener('pointerdown', this.pickObserverPositionOnRelease);
        this.props.sceneContext.scene.viewport.addEventListener('pointermove', this.setObserverDirectionFromCursor);
        this.props.sceneContext.map.addEventListener('object-created', this.mapObjectCreated);
    }
    componentWillUnmount() {
        this.props.sceneContext.scene.viewport.removeEventListener('pointerdown', this.pickObserverPositionOnRelease);
        this.props.sceneContext.scene.viewport.removeEventListener('pointermove', this.setObserverDirectionFromCursor);
        this.props.sceneContext.map.removeEventListener('object-created', this.mapObjectCreated);
    }
    componentDidUpdate(prevProps, prevState) {
        if (this.state.panelVisible !== prevState.panelVisible && this.transformControls) {
            this.transformControls.enabled = this.state.panelVisible && this.state.gizmoVisible;
            this.transformControls.getHelper().visible = this.state.panelVisible && this.state.gizmoVisible;
            this.props.sceneContext.scene.notifyChange(this.transformControls.getHelper());
            this.clickState = 'set';
        }
    }
    render() {
        return (
            <SideBar icon="eye" id="Viewshed3D"
                onHide={() => this.setState({panelVisible: false})}
                onShow={() => this.setState({panelVisible: true})}
                title={LocaleUtils.tr("appmenu.items.Viewshed3D")} width="20em"
            >
                {() => ({
                    body: this.renderBody()
                })}
            </SideBar>
        );
    }
    renderBody() {
        const units = CoordinatesUtils.getUnits(this.props.sceneContext.mapCrs);
        const phi = Math.asin(this.state.observerDir.z);
        const theta = Math.atan2(this.state.observerDir.y, this.state.observerDir.x);
        return (
            <div className="viewshed3d-body">
                <table className="viewshed3d-optionstable">
                    <tbody>
                        <tr>
                            <td>{LocaleUtils.tr("common.mode")}</td>
                            <td>
                                <select onChange={this.setupViewshed} value={this.state.mode}>
                                    <option value="off">{LocaleUtils.tr("common.disabled")}</option>
                                    <option value="omnidirectional">{LocaleUtils.tr("viewshed3d.omnidirectional")}</option>
                                    <option value="frustum">{LocaleUtils.tr("viewshed3d.frustum")}</option>
                                </select>
                            </td>
                        </tr>
                        {this.state.mode !== "off" && [
                            (<tr key="ObserverPosTitle">
                                <td colSpan="2">{LocaleUtils.tr("viewshed3d.observerpos")}</td>
                            </tr>),
                            (<tr key="ObserverPos">
                                <td colSpan="2">
                                    <div className="viewshed3d-controlgroup">
                                        <span>x: </span><NumberInput onChange={x => this.updateObserverPos({x})} value={this.state.observerPos.x}/>
                                        <span>y: </span><NumberInput onChange={y => this.updateObserverPos({y})} value={this.state.observerPos.y}/>
                                        <span>z: </span><NumberInput onChange={z => this.updateObserverHeight(z)} value={this.state.relHeight}/>
                                        <MenuButton menuIcon={this.state.zMode === 'absolute' ? 'above_zero' : 'above_terr'}>
                                            <div onClick={() => this.setZMode('absolute')}><Icon icon="above_zero" /></div>
                                            <div onClick={() => this.setZMode('terrain')}><Icon icon="above_terr" /></div>
                                        </MenuButton>
                                    </div>
                                </td>
                            </tr>),
                            this.state.mode === 'frustum' && (
                                <tr key="ObserverDir">
                                    <td colSpan="2">
                                        <div className="viewshed3d-controlgroup">
                                            <span>θ: </span><NumberInput decimals={1} onChange={newtheta => this.updateObserverAngle(phi, (-newtheta + 90) / 180 * Math.PI)} suffix="°" value={-theta / Math.PI * 180 + 90}/>
                                            <span>φ: </span><NumberInput decimals={1} onChange={newphi => this.updateObserverAngle(newphi / 180 * Math.PI, theta)} suffix="°" value={phi / Math.PI * 180}/>
                                        </div>
                                    </td>
                                </tr>),
                            this.state.mode === 'frustum' && (
                                <tr key="SetFromCamera">
                                    <td colSpan={2}><Button onClick={this.setFrustumFromCamera}>{LocaleUtils.tr("viewshed3d.setfromcamera")}</Button></td>
                                </tr>
                            ),
                            (<tr key="Terrain">
                                <td>{LocaleUtils.tr("viewshed3d.includeterrain")}</td>
                                <td><ToggleSwitch active={this.state.terrain} onChange={this.toggleTerrain} /></td>
                            </tr>),
                            (<tr key="Colors">
                                <td>{LocaleUtils.tr("viewshed3d.coloring")}</td>
                                <td>
                                    <div className="viewshed3d-controlgroup">
                                        <Icon icon="eye" size="large" title={LocaleUtils.tr("viewshed3d.visiblecolor")} />
                                        <ColorButton alpha color={this.state.visibleColor} onColorChanged={this.updateVisibleColor} />
                                        <Icon icon="eye-slash" size="large" title={LocaleUtils.tr("viewshed3d.occludedcolor")} />
                                        <ColorButton alpha color={this.state.occludedColor} onColorChanged={this.updateOccludedColor} />
                                    </div>
                                </td>
                            </tr>),
                            (<tr key="MaxDist">
                                <td>{LocaleUtils.tr("viewshed3d.maxDistance")}</td>
                                <td><NumberInput min={10} onChange={this.updateMaxDistance} suffix={" " + units} value={this.state.maxDistance} /></td>
                            </tr>),
                            (<tr key="Bias">
                                <td>{LocaleUtils.tr("viewshed3d.bias")}</td>
                                <td><NumberInput decimals={1} max={100} min={0.1} onChange={this.updateBias} value={this.state.bias} /></td>
                            </tr>)
                            /* (<tr key="TerrainRes">
                                <td>{LocaleUtils.tr("viewshed3d.terrainres")}</td>
                                <td><NumberInput max={128} min={16} onChange={this.updateMapResolution} value={this.state.mapResolution} /></td>
                            </tr> )*/
                        ]}
                    </tbody>
                </table>
            </div>
        );
    }
    renderCubemapOptions = () => {
        return [(
            <tr key="gizmo">
                <td colSpan="2">
                    <label>
                        <input checked={this.state.gizmoVisible} onChange={this.setGizmoVisible} type="checkbox" />
                        {' '}{LocaleUtils.tr("viewshed3d.showgizmo")}
                    </label>
                </td>
            </tr>
        )];
    };
    setupViewshed = (ev) => {
        this.clickState = 'set';
        const newState = {};
        newState.mode = ev.target.value;
        if (this.viewshed) {
            this.props.sceneContext.scene.removeEventListener('after-render', this.updateViewshed);
            this.viewshed.dispose();
            this.viewshed = null;
            if (this.transformControls) {
                this.transformControls.removeEventListener('dragging-changed', this.onControlDrag);
                this.transformControls.removeEventListener('objectChange', this.onControlChange);
                this.transformControls.removeEventListener('change', this.onControlChange);
                this.props.sceneContext.eventDispatcher.removeEventListener('cameraChanged', this.updateTransformHelper);
                this.props.sceneContext.scene.remove(this.transformControls.getHelper());
                this.transformControls.detach();
                this.transformControls = null;
            }
            if (this.observerMesh) {
                this.props.sceneContext.scene.remove(this.observerMesh);
                this.observerMesh = null;
            }
            this.props.sceneContext.scene.notifyChange();
        }
        if (newState.mode !== 'off') {
            const mode = newState.mode === 'frustum' ? ViewshedMode.Frustum : ViewshedMode.Omnidirectional;
            if (!this.viewshed) {
                const scene = this.props.sceneContext.scene;
                const camera = this.props.sceneContext.scene.view.camera;
                const renderer = this.props.sceneContext.scene.renderer;

                // Observer sphere
                let sceneTarget;
                const intersection = this.props.sceneContext.getSceneIntersection(0, 0);
                if (intersection) {
                    sceneTarget = intersection.point;
                } else {
                    sceneTarget = scene.view.controls.target.clone();
                    sceneTarget.z = this.props.sceneContext.getTerrainHeightFromMap([
                        sceneTarget.x, sceneTarget.y
                    ]) ?? 0;
                }
                sceneTarget.z += 10;
                newState.observerPos = {x: sceneTarget.x, y: sceneTarget.y, z: sceneTarget.z};
                newState.observerDir = {x: 0, y: 1, z: 0};

                this.observerMesh = new Mesh(new SphereGeometry(1), new MeshStandardMaterial({color: new Color(0x0000ff)}));
                this.observerMesh.position.copy(sceneTarget);
                this.observerMesh.updateMatrixWorld(true);
                scene.add(this.observerMesh);

                // Observer controls
                this.transformControls = new TransformControls(camera, renderer.domElement);
                this.transformControls.setMode('translate');
                this.transformControls.addEventListener('dragging-changed', this.onControlDrag);
                this.transformControls.addEventListener('objectChange', this.onControlChange);
                this.transformControls.addEventListener('change', this.onControlChange);
                this.transformControls.setSpace('local');
                this.transformControls.attach(this.observerMesh);
                this.transformControls.getHelper().updateMatrixWorld();
                scene.add(this.transformControls.getHelper());
                this.props.sceneContext.eventDispatcher.addEventListener('cameraChanged', this.updateTransformHelper);

                const context = this.props.sceneContext;
                const options = {
                    instance: this.props.sceneContext.scene,
                    mode: mode,
                    textureSize: this.state.textureSize,
                    objects: this.state.terrain ? [...context.collisionObjects, context.getMap()] : context.collisionObjects,
                    origin: new Vector3(newState.observerPos.x, newState.observerPos.y, newState.observerPos.z),
                    direction: new Vector3(newState.observerDir.x, newState.observerDir.y, newState.observerDir.z),
                    maxDistance: this.state.maxDistance,
                    visibleColor: new Vector4().fromArray(this.state.visibleColor),
                    occludedColor: new Vector4().fromArray(this.state.occludedColor),
                    bias: this.state.bias,
                    fov: this.props.sceneContext.scene.view.camera.fov
                };
                this.viewshed = new Viewshed(options);
                this.viewshed.render();
                this.props.sceneContext.scene.notifyChange();
            } else {
                this.viewshed.mode = mode;
            }
        }
        this.setState(newState);
    };
    updateViewshed = () => {
        if (this.viewshed) {
            this.viewshed.render();
        }
    };
    updateObserverPos = (diff) => {
        const newPos = {...this.state.observerPos, ...diff};
        newPos.z = this.state.relHeight;
        if (this.state.zMode === 'terrain') {
            newPos.z += this.props.sceneContext.getTerrainHeightFromMap([newPos.x, newPos.y]) ?? 0;
        }
        this.setObserverPosition(newPos, this.state.observerDir);
    };
    updateObserverAngle = (phi, theta) => {
        const direction = {
            x: Math.cos(phi) * Math.cos(theta),
            y: Math.cos(phi) * Math.sin(theta),
            z: Math.sin(phi)
        };
        this.setObserverPosition(this.state.observerPos, direction);
    };
    updateObserverHeight = (z) => {
        this.setState({relHeight: z}, this.updateObserverPos);
    };
    updateVisibleColor = (color) => {
        if (this.viewshed) {
            this.viewshed.visibleColor = new Vector4().fromArray(color);
            this.viewshed.render();
        }
        this.setState({visibleColor: color});
    };
    updateOccludedColor = (color) => {
        if (this.viewshed) {
            this.viewshed.occludedColor = new Vector4().fromArray(color);
            this.viewshed.render();
        }
        this.setState({occludedColor: color});
    };
    updateMaxDistance = (d) => {
        if (this.viewshed) {
            this.viewshed.maxDistance = d;
            this.viewshed.render();
        }
        this.setState({maxDistance: d});
    };
    updateBias = (bias) => {
        if (this.viewshed) {
            this.viewshed.bias = bias;
            this.viewshed.render();
        }
        this.setState({bias: bias});
    };
    updateMapResolution = (res) => {
        this.props.sceneContext.map.segments = res;
        if (this.viewshed) {
            this.viewshed.render();
        }
        this.setState({mapResolution: res});
    };
    toggleTerrain = () => {
        this.setState(state => {
            const terrain = !state.terrain;
            if (this.viewshed) {
                const context = this.props.sceneContext;
                this.viewshed.objects = terrain ? [...context.collisionObjects, context.getMap()] : context.collisionObjects;
                this.viewshed.render();
            }
            return {terrain: terrain};
        });
    };
    setGizmoVisible = (ev) => {
        if (this.transformControls) {
            this.transformControls.getHelper().visible = ev.target.checked;
        }
        this.setState({gizmoVisible: ev.target.checked});
    };
    setZMode = (mode) => {
        this.setState(state => {
            if (state.zMode !== mode) {
                const p = state.observerPos;
                const terrH = this.props.sceneContext.getTerrainHeightFromMap([p.x, p.y]) ?? 0;
                return {zMode: mode, relHeight: mode === 'absolute' ? state.relHeight + terrH : state.relHeight - terrH};
            } else {
                return {};
            }
        });
    };
    updateTransformHelper = () => {
        this.transformControls.getHelper().updateMatrixWorld();
        this.props.sceneContext.scene.notifyChange();
    };
    onControlDrag = (event) => {
        this.props.sceneContext.scene.view.controls.enabled = !event.value;
    };
    setObserverPosition = (p, dir) => {
        const terrH = this.props.sceneContext.getTerrainHeightFromMap([p.x, p.y]) ?? 0;
        p.z = Math.max(p.z, terrH);
        this.setState(state => ({
            observerPos: {x: p.x, y: p.y, z: p.z},
            observerDir: {x: dir.x, y: dir.y, z: dir.z},
            relHeight: state.zMode === 'terrain' ? p.z - terrH : p.z
        }));
        this.observerMesh.position.set(p.x, p.y, p.z);
        this.observerMesh.lookAt(new Vector3(p.x + dir.x, p.y + dir.y, p.z + dir.z));
        this.observerMesh.updateMatrixWorld(true);
        this.transformControls.getHelper().updateMatrixWorld();
        this.props.sceneContext.scene.notifyChange(this.observerMesh);
        this.props.sceneContext.scene.notifyChange(this.transformControls.getHelper());
        if (this.viewshed) {
            this.viewshed.origin = new Vector3(p.x, p.y, p.z);
            this.viewshed.direction = new Vector3(dir.x, dir.y, dir.z);
            this.viewshed.render();
        }
    };
    onControlChange = () => {
        this.setObserverPosition(this.observerMesh.position, this.state.observerDir);
    };
    pickObserverPositionOnRelease = (ev) => {
        if (ev.button !== 0 || !this.state.panelVisible || !this.observerMesh) {
            return;
        }
        ev.view.addEventListener('pointerup', this.pickObserverPosition, {once: true});
        ev.view.addEventListener('pointermove', () => {
            ev.view.removeEventListener('pointerup', this.pickObserverPosition);
        }, {once: true});
    };
    pickObserverPosition = (ev) => {
        if (this.clickState === 'set') {
            const rect = ev.target.getBoundingClientRect();
            const x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
            const y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
            const inter = this.props.sceneContext.getSceneIntersection(x, y, false);
            if (inter) {
                const z = this.state.zMode === 'terrain' ? inter.point.z + this.state.relHeight : inter.point.z;
                const pos = new Vector3(inter.point.x, inter.point.y, z);
                this.setObserverPosition(pos, this.state.observerDir);
                if (this.state.mode === 'frustum') {
                    this.clickState = 'rotate';
                }
            }
        } else if (this.clickState === 'rotate') {
            this.clickState = 'set';
        }
    };
    setObserverDirectionFromCursor = (ev) => {
        if (this.observerMesh && this.state.panelVisible && this.clickState === 'rotate') {
            const rect = ev.target.getBoundingClientRect();
            const x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
            const y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
            const inter = this.props.sceneContext.getSceneIntersection(x, y, false);
            if (inter) {
                const dir = new Vector3().subVectors(inter.point, this.state.observerPos);
                dir.z = 0;
                this.setObserverPosition(this.state.observerPos, dir.normalize());
            }
        }
    };
    setFrustumFromCamera = () => {
        this.clickState = 'set';
        const camera = this.props.sceneContext.scene.view.camera;
        const position = camera.getWorldPosition(new Vector3());
        const direction = camera.getWorldDirection(new Vector3());
        this.setObserverPosition(position, direction);
    };
    mapObjectCreated = () => {
        if (this.viewshed) {
            this.viewshed.render();
        }
    };
}
