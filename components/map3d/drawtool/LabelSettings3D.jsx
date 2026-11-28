/**
 * Copyright Sourcepole AG
 * All rights reserved.
 *
 * This source code is licensed under the BSD-style license found in the
 * LICENSE file in the root directory of this source tree.
 */

import React from "react";

import PropTypes from "prop-types";

import ConfigUtils from "../../../utils/ConfigUtils";
import LocaleUtils from "../../../utils/LocaleUtils";
import Icon from "../../Icon";
import Button from "../../widgets/Button";
import ColorButton from "../../widgets/ColorButton";
import NumberInput from "../../widgets/NumberInput";
import TextInput from "../../widgets/TextInput";
import ToggleSwitch from "../../widgets/ToggleSwitch";
import {updateObjectLabel} from "../utils/MiscUtils3D";

import './style/LabelSettings3D.css';


const DefaultLabelStyle = {
    textSize: 10,
    textColor: [255, 255, 255],
    bgColor: [41, 120, 180, 0.75],
    outlineColor: [255, 255, 255]
};

export default class LabelSettings3D extends React.PureComponent {
    static propTypes = {
        object3d: PropTypes.object,
        sceneContext: PropTypes.object
    };
    componentDidMount() {
        this.componentDidUpdate({});
    }
    componentDidUpdate(prevProps) {
        if (this.props.object3d !== prevProps.object3d) {
            const defaultLabelOffset = ConfigUtils.getPluginConfig("View3D")?.cfg?.defaultLabelOffset ?? 80;
            this.setState({
                ...DefaultLabelStyle,
                ...this.props.object3d.userData.labelStyle,
                label: this.props.object3d.userData.label || "",
                labelOffset: this.props.object3d.userData.labelOffset ?? defaultLabelOffset,
                labelLeaderLine: this.props.object3d.userData.labelLeaderLine ?? true
            });
        }
    }
    state = {
        menuVisible: false
    };
    render() {
        return (
            <div className="redlining-controlsbar label3d-controlsbar" key="Label">
                <div className="redlining-control redlining-control-fill controlgroup">
                    <span>{LocaleUtils.tr("draw3d.label")}:&nbsp;</span>
                    <TextInput className="controlgroup-fillitem" focusOnRef onChange={this.setLabel} value={this.state.label} />
                    <Button disabled={!this.props.object3d} onClick={this.toggleMenu} pressed={this.state.menuVisible}>
                        <Icon icon="cog" />
                    </Button>
                </div>
                {this.state.menuVisible && (
                    <div className="label3d-settings-menu">
                        <table>
                            <tbody>
                                <tr>
                                    <td>{LocaleUtils.tr("common.text")}</td>
                                    <td>
                                        <div>
                                            <NumberInput max={999} min={1} onChange={this.setTextSize} suffix="pt" value={this.state.textSize} />
                                            <ColorButton alpha={false} color={this.state.textColor} onColorChanged={this.setTextColor} />
                                        </div>
                                    </td>
                                </tr>
                                <tr>
                                    <td>{LocaleUtils.tr("common.frame")}</td>
                                    <td>
                                        <div>
                                            <Icon icon="pen" size="large" /><ColorButton alpha={false} color={this.state.outlineColor} onColorChanged={this.setOutlineColor} />
                                            <Icon icon="fill" size="large" /><ColorButton color={this.state.bgColor} onColorChanged={this.setBgColor} />
                                        </div>
                                    </td>
                                </tr>
                                <tr>
                                    <td>{LocaleUtils.tr("draw3d.labelOffset")}</td>
                                    <td><NumberInput max={999} min={1} onChange={this.setLabelOffset} value={this.state.labelOffset} /></td>
                                </tr>
                                <tr>
                                    <td>{LocaleUtils.tr("draw3d.leaderLine")}</td>
                                    <td><ToggleSwitch active={this.state.labelLeaderLine} onChange={this.toggleLabelLeaderLine} /></td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        );
    }
    toggleMenu = () => {
        this.setState(state => ({menuVisible: !state.menuVisible}));
    };
    setTextSize = (textSize) => {
        this.updateLabelStyle({textSize});
    };
    setTextColor = (textColor) => {
        this.updateLabelStyle({textColor});
    };
    setBgColor = (bgColor) => {
        this.updateLabelStyle({bgColor});
    };
    setOutlineColor = (outlineColor) => {
        this.updateLabelStyle({outlineColor});
    };
    setLabel = (label) => {
        if (!this.props.object3d.userData.textOnly || label) {
            this.setState({label});
            this.props.object3d.userData.label = label;
            updateObjectLabel(this.props.object3d, this.props.sceneContext);
        }
    };
    setLabelOffset = (labelOffset) => {
        this.setState({labelOffset});
        this.props.object3d.userData.labelOffset = labelOffset;
        updateObjectLabel(this.props.object3d, this.props.sceneContext);
    };
    toggleLabelLeaderLine = (labelLeaderLine) => {
        this.setState({labelLeaderLine});
        this.props.object3d.userData.labelLeaderLine = labelLeaderLine;
        updateObjectLabel(this.props.object3d, this.props.sceneContext);
    };
    updateLabelStyle = (diff) => {
        this.setState(diff);
        this.props.object3d.userData.labelStyle = {
            ...this.props.object3d.userData.labelStyle,
            ...diff
        };
        updateObjectLabel(this.props.object3d, this.props.sceneContext);
    };
}
