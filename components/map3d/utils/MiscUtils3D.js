/**
 * Copyright Sourcepole AG
 * All rights reserved.
 *
 * This source code is licensed under the BSD-style license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {Box3, BufferGeometry, Color, Matrix3, Matrix4, Mesh, Vector2, Vector3} from 'three';
import {MeshLine, MeshLineMaterial} from 'three.meshline';
import {CSS2DObject} from "three/addons/renderers/CSS2DRenderer";

import ConfigUtils from '../../../utils/ConfigUtils';
import convexHull from '../../../utils/QuickHull2D';


export function createLabelObject(text, pos, sceneContext, offset, parentObject = null) {
    const labelEl = document.createElement("span");
    labelEl.className = "map3d-object-label";
    if (text.startsWith("<")) {
        labelEl.innerHTML = text;
    } else {
        labelEl.textContent = text;
    }
    const labelStyle = parentObject?.userData?.labelStyle || {};
    if (labelStyle.textSize) {
        labelEl.style.fontSize = `${labelStyle.textSize}pt`;
    }
    if (labelStyle.textColor) {
        labelEl.style.color = `rgb(${labelStyle.textColor.join(",")})`;
    }
    if (labelStyle.bgColor) {
        labelEl.style.backgroundColor = `rgb(${labelStyle.bgColor.join(",")})`;
    }
    if (labelStyle.outlineColor) {
        labelEl.style.borderColor = `rgb(${labelStyle.outlineColor.join(",")})`;
    }
    const labelObject = new CSS2DObject(labelEl);
    labelObject.position.set(pos.x, pos.y, pos.z + offset);
    labelObject.updateMatrixWorld();
    // Leader line
    const style = getComputedStyle(sceneContext.scene.viewport);
    const leaderLineColor = labelEl.style.leaderLineColor || style.getPropertyValue('--label-3d-leaderline-color').trim();
    const leaderLineWidth = parseFloat(style.getPropertyValue('--label-3d-leaderline-width').trim()) ?? 2;

    const linegeom = new MeshLine();
    linegeom.setGeometry(new BufferGeometry().setFromPoints([new Vector3(0, 0, 0), new Vector3(0, 0, -offset)]));
    const resolution = new Vector2(sceneContext.scene.view.width, sceneContext.scene.view.height);
    const linemat = new MeshLineMaterial({color: new Color(leaderLineColor), resolution: resolution, lineWidth: leaderLineWidth, sizeAttenuation: 0});
    const linemesh = new Mesh(linegeom, linemat);
    labelObject.add(linemesh);
    linemesh.updateMatrixWorld();
    labelObject.userData.sceneResizeCallback = ({width, height}) => {
        linemat.resolution.set(width, height);
    };
    labelObject.userData.offset = offset;
    sceneContext.scene.view.addEventListener('view-resized', labelObject.userData.sceneResizeCallback);
    return labelObject;
}

export function updateObjectLabel(sceneObject, sceneContext) {
    let labelObject = sceneObject.children.find(child => child.isCSS2DObject);
    if (sceneObject.userData.label) {
        if (!labelObject) {
            const defaultLabelOffset = ConfigUtils.getPluginConfig("View3D")?.cfg?.defaultLabelOffset ?? 80;
            labelObject = createLabelObject(sceneObject.userData.label, new Vector3(0, 0, 0), sceneContext, sceneObject.userData.labelOffset ?? defaultLabelOffset, sceneObject);
            sceneObject.add(labelObject);
            sceneObject.updateMatrixWorld();
            labelObject.userData.removeCallback = () => {
                // Explicitly remove label DOM element
                labelObject.element.parentNode?.removeChild?.(labelObject.element);
            };
            sceneObject.addEventListener('removed', labelObject.userData.removeCallback);
        } else {
            labelObject.element.textContent = sceneObject.userData.label;
            const labelStyle = sceneObject.userData?.labelStyle || {};
            if (labelStyle.textSize) {
                labelObject.element.style.fontSize = `${labelStyle.textSize}pt`;
            }
            if (labelStyle.textColor) {
                labelObject.element.style.color = `rgb(${labelStyle.textColor.join(",")})`;
            }
            if (labelStyle.bgColor) {
                labelObject.element.style.backgroundColor = `rgb(${labelStyle.bgColor.join(",")})`;
                labelObject.children[0].material.color = new Color(labelObject.element.style.backgroundColor);
            }
            if (labelStyle.outlineColor) {
                labelObject.element.style.borderColor = `rgb(${labelStyle.outlineColor.join(",")})`;
            }
            if (labelStyle.leaderLineColor) {
                const c = labelStyle.leaderLineColor;
                labelObject.children[0].material.color.set(c[0] / 255, c[1] / 255, c[2] / 255);
            }
            if (sceneObject.userData.labelOffset !== undefined && sceneObject.userData.labelOffset !== labelObject.userData.offset) {
                labelObject.position.z += sceneObject.userData.labelOffset - labelObject.userData.offset;
                labelObject.userData.offset = sceneObject.userData.labelOffset;
                labelObject.children[0].geometry.setGeometry(
                    new BufferGeometry().setFromPoints([
                        new Vector3(0, 0, 0),
                        new Vector3(0, 0, -sceneObject.userData.labelOffset)
                    ])
                );
                labelObject.updateMatrixWorld(true);
            }
            labelObject.children[0].visible = sceneObject.userData.labelLeaderLine ?? true;
            sceneContext.scene.notifyChange(labelObject);
        }
    } else if (labelObject) {
        sceneObject.removeEventListener('removed', labelObject.userData.removeCallback);
        sceneContext.scene.view.removeEventListener('view-resized', labelObject.userData.sceneResizeCallback);
        // Remove leaderline first, as the remove trigger of the CSS2DObject assumes children are CSS2DObjects as well
        labelObject.children[0].removeFromParent();
        labelObject.removeFromParent();
    }
}

export function computeOBBXY(mesh) {
    // Idea:
    // - compute convex hull of 2D points (XY plane)
    // - for each edge of the hull, compute box oriented to that edge, and check which results in minimum box area

    const pos = mesh.geometry.getAttribute('position');
    const n = pos.count;
    if (n === 0) {
        return null;
    }

    // Collect 2D points
    const pointsxy = new Array(n);
    let zmin = Infinity;
    let zmax = -Infinity;

    for (let i = 0; i < n; i++) {
        const p = new Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(mesh.matrixWorld);
        pointsxy[i] = [p.x, p.y];
        zmin = Math.min(zmin, p.z);
        zmax = Math.max(zmax, p.z);
    }

    // Compute convex hull
    const hull = convexHull(pointsxy);
    if (hull.length < 3) {
        return null;
    }

    // Edge sweep
    let bestArea = Infinity;
    let best = null;

    for (let i = 0; i < hull.length; i++) {
        const p0 = new Vector2(...hull[i]);
        const p1 = new Vector2(...hull[(i + 1) % hull.length]);

        const u = new Vector2().subVectors(p1, p0).normalize();
        const v = new Vector2(u.y, -u.x);

        let umin = Infinity;
        let umax = -Infinity;
        let vmin = Infinity;
        let vmax = -Infinity;

        for (let j = 0; j < hull.length; j++) {
            const p = new Vector2(...hull[j]);
            const pu = p.dot(u);
            const pv = p.dot(v);

            if (pu < umin) umin = pu;
            if (pu > umax) umax = pu;
            if (pv < vmin) vmin = pv;
            if (pv > vmax) vmax = pv;
        }

        const area = (umax - umin) * (vmax - vmin);

        if (area < bestArea) {
            bestArea = area;
            best = {u, v, umin, umax, vmin, vmax};
        }
    }

    const {u, v, umin, umax, vmin, vmax} = best;

    const center = new Vector3(
        u.x * (umin + umax) / 2 + v.x * (vmin + vmax) / 2,
        u.y * (umin + umax) / 2 + v.y * (vmin + vmax) / 2,
        (zmin + zmax) / 2
    );
    return {
        center,
        axes: [
            new Vector3(u.x, u.y, 0),
            new Vector3(v.x, v.y, 0),
            new Vector3(0, 0, 1)
        ],
        halfSizes: new Vector3(
            (umax - umin) / 2,
            (vmax - vmin) / 2,
            (zmax - zmin) / 2
        )
    };
}

export class TileMeshHelper {
    constructor(object) {
        this.object = object;
        if (object.userData.structuralMetadata) {
            const meshFeatures = object.userData.meshFeatures ?? object.userData.gltfExtensions?.EXT_instance_features;
            if (meshFeatures) {
                // Get featureId via featureId attribute
                const featureSetIndex = 0; // usually 0 unless multiple feature sets
                const featureSet = meshFeatures.featureIds[featureSetIndex];
                this.propertyTable = featureSet.propertyTable;
                this.featureIdAttr = object.geometry.getAttribute(`_feature_id_${featureSet.attribute}`) || object.geometry.getAttribute(`_FEATURE_ID_${featureSet.attribute}`);
            } else {
                // This fallback should probably not be neccessary!
                this.propertyTable = 0;
                this.featureIdAttr = object.geometry.getAttribute('_feature_id_0') || object.geometry.getAttribute('_FEATURE_ID_0');
            }
        } else if ('_batchid' in object.geometry.attributes) {
            // Get featureId via batchId attribute
            this.propertyTable = null;
            this.featureIdAttr = object.geometry.getAttribute('_batchid');
        } else if ('_BATCHID' in object.geometry.attributes) {
            // Get featureId via batchId attribute
            this.propertyTable = null;
            this.featureIdAttr = object.geometry.getAttribute('_BATCHID');
        } else {
            /* eslint-disable-next-line */
            console.warn("Cannot determine tile mesh feature index attribute")
            this.featureIdAttr = null;
        }
        this.tileObject = object;
        while (this.tileObject.parent && !this.tileObject.parent.isTilesGroup) {
            this.tileObject = this.tileObject.parent;
        }
        this.propertiesCache = {};
    }
    getWorldBBox() {
        if (this.object.isInstancedMesh) {
            const globalBox = new Box3();
            const tempBox = new Box3();
            const tempMatrix = new Matrix4();

            for (let i = 0; i < this.object.count; i++) {
                this.object.getMatrixAt(i, tempMatrix);

                tempBox.copy(this.object.geometry.boundingBox);
                tempBox.applyMatrix4(tempMatrix);
                globalBox.union(tempBox);
            }
            return globalBox.applyMatrix4(this.object.matrixWorld);
        } else {
            return this.object.geometry.boundingBox.clone().applyMatrix4(this.object.matrixWorld);
        }
    }
    getPickFeatureId(pick) {
        if (pick.instanceId) {
            return this.featureIdAttr ? this.featureIdAttr.getX(pick.instanceId) : pick.instanceId;
        } else {
            return this.featureIdAttr ? this.featureIdAttr.getX(pick.instanceId ?? pick.face.a) : null;
        }
    }
    getFeatureIdAttr() {
        return this.featureIdAttr;
    }
    getFeatureIds() {
        const featureIds = new Set();
        if (this.featureIdAttr) {
            for (let i = 0; i < this.featureIdAttr.count; i++) {
                featureIds.add(this.featureIdAttr.getX(i));
            }
        } else if (this.object.isInstancedMesh) {
            for (let i = 0; i < this.object.count; ++i) {
                featureIds.add(i);
            }
        }
        return featureIds;
    }
    getFeatureProperties(featureId) {
        if (featureId === null) {
            return {};
        } else if (featureId in this.propertiesCache) {
            return this.propertiesCache[featureId];
        } else if (this.object.userData.structuralMetadata) {
            this.propertiesCache[featureId] = this.object.userData.structuralMetadata.getPropertyTableData([this.propertyTable], [featureId])[0];
        } else if (this.tileObject.batchTable) {
            this.propertiesCache[featureId] = this.tileObject.batchTable.getDataFromId(featureId);
        } else {
            this.propertiesCache[featureId] = {};
        }
        return this.propertiesCache[featureId];
    }
    getTileUserData() {
        return this.tileObject.userData;
    }
    forEachFeatureTriangle(featureId, callback) {
        if (this.object.isInstancedMesh) {
            const matrix = new Matrix4();
            this.object.getMatrixAt(featureId, matrix);
            const normalMatrix = new Matrix3().getNormalMatrix(matrix);
            if (this.object.geometry.index) {
                const indices = this.object.geometry.index.array;
                for (let tri = 0; tri < indices.length; tri += 3) {
                    const i0 = indices[tri];
                    const i1 = indices[tri + 1];
                    const i2 = indices[tri + 2];
                    callback(i0, i1, i2, matrix, normalMatrix);
                }
            } else {
                const position = this.object.geometry.getAttribute('position');
                for (let tri = 0; tri < position.length; tri += 3) {
                    callback(tri, tri + 1, tri + 2, matrix, normalMatrix);
                }
            }

        }
        if (!this.featureIdAttr) {
            return;
        } else if (this.object.geometry.index) {
            // For indexed geometries, index attribute contains a sequence of triangle index triplets
            const indices = this.object.geometry.index.array;
            for (let tri = 0; tri < indices.length; tri += 3) {
                const i0 = indices[tri];
                if (this.featureIdAttr.getX(i0) === featureId) {
                    const i1 = indices[tri + 1];
                    const i2 = indices[tri + 2];
                    callback(i0, i1, i2, null, null);
                }
            }
        } else {
            // For non-index geometries, the id attribute contains a sequence of triangle vertex indices
            for (let tri = 0; tri < this.featureIdAttr.count; tri += 3) {
                if (this.featureIdAttr.getX(tri) === featureId) {
                    callback(tri, tri + 1, tri + 2, null, null);
                }
            }
        }
    }
    getPosition(idx, matrix = null) {
        const posAttr = this.object.geometry.attributes.position;
        const pos = new Vector3(posAttr.getX(idx), posAttr.getY(idx), posAttr.getZ(idx));
        if (matrix) {
            pos.applyMatrix4(matrix);
        }
        return pos;
    }
    getNormal(idx, matrix = null) {
        const norAttr = this.object.geometry.attributes.normal;
        const pos = new Vector3(norAttr.getX(idx), norAttr.getY(idx), norAttr.getZ(idx));
        if (matrix) {
            pos.applyMatrix3(matrix).normalize();
        }
        return pos;
    }
}
