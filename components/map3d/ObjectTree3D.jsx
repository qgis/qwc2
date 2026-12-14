import React from "react";

import PropTypes from "prop-types";

import LocaleUtils from "../../utils/LocaleUtils";
import {ToggleSet} from "../../utils/MiscUtils";
import withTooltip from "../../utils/Tooltip";
import Icon from "../Icon";

import "./style/ObjectTree3D.css";


export default class ObjectTree3D extends React.PureComponent {
    static propTypes = {
        defaultChecked: PropTypes.bool,
        disabled: PropTypes.bool,
        objectCheckState: PropTypes.instanceOf(ToggleSet),
        sceneContext: PropTypes.object,
        toggleObject: PropTypes.func
    };
    render() {
        const sceneContext = this.props.sceneContext;
        const terrain = {type: "terrain", objectId: "__terrain", title: LocaleUtils.tr("map3d.terrain"), visibility: true};
        const objects = [
            terrain,
            ...Object.values(sceneContext.objectTree).filter(entry => entry.objectId !== undefined)
        ];
        let toggleAllIcon = this.props.defaultChecked ? "checked" : "unchecked";
        let toggleAllValue = true;
        const toggleAllState = objects.reduce((res, entry) => res + this.props.objectCheckState.has(entry.objectId), 0);
        if (toggleAllState === objects.length) {
            toggleAllIcon = this.props.defaultChecked ? "unchecked" : "checked";
            toggleAllValue = false;
        } else if (toggleAllState > 0) {
            toggleAllIcon = "tristate";
        }
        return (
            <div className="objectree3d">
                <div
                    className="objectree3d-item objectree3d-item-toggleall"
                    onClick={!this.props.disabled ? () => this.toggleAllObjects(objects, toggleAllValue) : null}
                >
                    <Icon className="objectree3d-item-checkbox" disabled={this.props.disabled} icon={toggleAllIcon} />
                    <span>{LocaleUtils.tr("common.toggleall")}</span>
                </div>
                {this.renderTreeEntry(terrain)}
                {sceneContext.objectTree.null.children.map(child => this.renderTreeEntry(sceneContext.objectTree[child]))}
            </div>
        );
    }
    renderTreeEntry = (entry, path = []) => {
        if (entry.children) {
            const checkState = this.groupCheckState(entry);
            const children = entry.children.map((child, idx) => (
                this.renderTreeEntry(this.props.sceneContext.objectTree[child], [...path, idx])
            )).filter(Boolean);
            return children.length > 0 ? (
                <div className="objectree3d-group" key={path.join(":")}>
                    <div
                        className="objectree3d-item" {...withTooltip(entry.title ?? entry.objectId)}
                        onClick={!this.props.disabled ? () => this.toggleGroup(entry, checkState === "checked") : null}
                    >
                        <Icon className="objectree3d-item-checkbox" disabled={this.props.disabled} icon={checkState} />
                        <span>{entry.title}</span>
                    </div>
                    <div className="objectree3d-group-children">
                        {children}
                    </div>
                </div>
            ) : null;
        } else if (entry.visibility) {
            const unchecked = this.props.objectCheckState.has(entry.objectId) === this.props.defaultChecked;
            return (
                <div
                    className="objectree3d-item"
                    key={entry.objectId}
                    onClick={!this.props.disabled ? () => this.toggleObject(entry.objectId, !unchecked) : null}
                    {...withTooltip(entry.title ?? entry.objectId)}
                >
                    <Icon className="objectree3d-item-checkbox" disabled={this.props.disabled} icon={unchecked ? "unchecked" : "checked"} />
                    <span>{entry.title ?? entry.objectId}</span>
                </div>
            );
        } else {
            return null;
        }
    };
    groupCheckState = (group) => {
        let checkedCount = 0;
        let totCount = 0;
        const objectTree = this.props.sceneContext.objectTree;
        const countChecked = (entry) => {
            if (entry.children) {
                entry.children.forEach(child => countChecked(objectTree[child]));
            } else {
                totCount += 1;
                checkedCount += (!this.props.objectCheckState.has(entry.objectId) === this.props.defaultChecked) ? 1 : 0;
            }
        };
        countChecked(group);
        if (checkedCount === 0) {
            return "unchecked";
        } else if (checkedCount === totCount) {
            return "checked";
        } else {
            return "tristate";
        }
    };
    toggleGroup = (group, newState) => {
        const objectTree = this.props.sceneContext.objectTree;
        const toggleChildren = (entry) => {
            if (entry.children) {
                entry.children.forEach(child => toggleChildren(objectTree[child]));
            } else {
                this.toggleObject(entry.objectId, newState);
            }
        };
        toggleChildren(group);
    };
    toggleObject = (objectId, newState) => {
        this.props.toggleObject(objectId, newState);
    };
    toggleAllObjects = (objects, newState) => {
        objects.forEach(object => {
            this.props.toggleObject(object.objectId, newState);
        });
    };
}
