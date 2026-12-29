/**
 * Copyright Sourcepole AG
 * All rights reserved.
 *
 * This source code is licensed under the BSD-style license found in the
 * LICENSE file in the root directory of this source tree.
 */
import React from 'react';
import {connect} from 'react-redux';

import FileSaver from 'file-saver';
import isEmpty from 'lodash.isempty';
import mime from 'mime';
import PropTypes from 'prop-types';
import {v4 as uuidv4} from 'uuid';

import {setActiveLayerInfo} from '../actions/layerinfo';
import {LayerRole, addLayerFeatures, removeLayer, changeLayerProperty} from '../actions/layers';
import {zoomToExtent} from '../actions/map';
import {setCurrentTask} from '../actions/task';
import {openExternalUrl} from '../actions/windows';
import ConfigUtils from '../utils/ConfigUtils';
import {defaultHighlightStyle} from '../utils/FeatureStyles';
import {IdentifyExporters} from '../utils/IdentifyExporters';
import LayerUtils from '../utils/LayerUtils';
import LocaleUtils from '../utils/LocaleUtils';
import MapUtils from '../utils/MapUtils';
import MiscUtils, {Memoizer, ToggleSet} from '../utils/MiscUtils';
import Request from '../utils/Request';
import VectorLayerUtils from '../utils/VectorLayerUtils';
import Icon from './Icon';
import IdentifyAttribute from './IdentifyAttribute';
import IdentifyResult from './IdentifyResult';
import Button from './widgets/Button';
import ButtonBar from './widgets/ButtonBar';
import FeaturesTable from './widgets/FeaturesTable';
import NavBar from './widgets/NavBar';
import Spinner from './widgets/Spinner';
import ToggleSwitch from './widgets/ToggleSwitch';

import './style/IdentifyViewer.css';


class IdentifyViewer extends React.Component {
    static propTypes = {
        addLayerFeatures: PropTypes.func,
        changeLayerProperty: PropTypes.func,
        collapsible: PropTypes.bool,
        editConfigs: PropTypes.object,
        enableAggregatedReports: PropTypes.bool,
        enableCompare: PropTypes.bool,
        enableExport: PropTypes.oneOfType([PropTypes.bool, PropTypes.array]),
        exportGeometry: PropTypes.bool,
        highlightAllResults: PropTypes.bool,
        identifyResults: PropTypes.object,
        layers: PropTypes.array,
        longAttributesDisplay: PropTypes.oneOf(['ellipsis', 'wrap']),
        mapCrs: PropTypes.string,
        openExternalUrl: PropTypes.func,
        removeLayer: PropTypes.func,
        replaceImageUrls: PropTypes.bool,
        resultDisplayMode: PropTypes.string,
        resultGridSize: PropTypes.number,
        resultMultiDisplay: PropTypes.bool,
        resultsChanged: PropTypes.func,
        setActiveLayerInfo: PropTypes.func,
        setCurrentTask: PropTypes.func,
        showAttributeCopyButton: PropTypes.bool,
        showAttributeTableLink: PropTypes.bool,
        showHighlight: PropTypes.bool,
        showLayerSelector: PropTypes.bool,
        showLayerTitles: PropTypes.bool,
        showZoomToResults: PropTypes.bool,
        skipEmptyFeatureAttributes: PropTypes.bool,
        theme: PropTypes.object,
        zoomToExtent: PropTypes.func
    };
    static defaultProps = {
        longAttributesDisplay: 'ellipsis',
        enableAggregatedReports: true,
        resultDisplayMode: 'flat',
        resultGridSize: 200,
        resultMultiDisplay: false,
        showAttributeTableLink: true,
        showLayerTitles: true,
        showLayerSelector: true,
        showHighlight: true,
        highlightAllResults: true
    };
    state = {
        collapsedLayers: new ToggleSet(),
        expandedResults: new ToggleSet(),
        selectedResults: new ToggleSet(),
        reports: {},
        currentResult: null,
        settingsMenu: false,
        exportFormat: 'geojson',
        selectedAggregatedReport: "",
        generatingReport: false,
        selectedLayer: '',
        compareEnabled: false,
        multiViewEnabled: false,
        currentPage: 0,
        pageSize: 1,
        tableSelection: {}
    };
    constructor(props) {
        super(props);
        this.resultsTreeRef = null;
        this.currentResultElRef = null;
        this.scrollIntoView = false;
        this.bodyEl = null;
        this.state.exportFormat = !Array.isArray(props.enableExport) ? 'geojson' : props.enableExport[0];
        this.state.multiViewEnabled = props.resultMultiDisplay;
        this.selectionLayerId = uuidv4();
        this.highlightLayer = null;
        this.memoizer = new Memoizer();
    }
    componentDidMount() {
        this.onResultsUpdated({});
        if (this.props.highlightAllResults && this.props.showHighlight) {
            const results = this.state.selectedLayer !== '' ? {[this.state.selectedLayer]: this.props.identifyResults[this.state.selectedLayer]} : this.props.identifyResults;
            const layer = {
                id: this.selectionLayerId,
                role: LayerRole.SELECTION
            };
            this.props.addLayerFeatures(layer, Object.values(results).flat(), true);
        }
    }
    componentDidUpdate(prevProps, prevState) {
        if (this.props.identifyResults !== prevProps.identifyResults) {
            this.onResultsUpdated(prevProps.identifyResults);
        }

        // Scroll to selected result
        if (this.state.currentResult && this.state.currentResult !== prevState.currentResult &&
        this.resultsTreeRef && this.currentResultElRef && this.scrollIntoView) {
            this.resultsTreeRef.scrollTop = this.currentResultElRef.offsetTop - 10;
            this.scrollIntoView = false;
            this.currentResultElRef = null;
        }
        // Ensure currentPage is in range
        if (this.props.identifyResults !== prevProps.identifyResults || this.state.selectedLayer !== prevState.selectedLayer) {
            const results = this.state.selectedLayer !== '' ? {[this.state.selectedLayer]: this.props.identifyResults[this.state.selectedLayer]} : this.props.identifyResults;
            const count = Object.values(results).flat().length;
            this.setState(state => ({currentPage: Math.max(0, Math.min(state.currentPage, count - 1))}));
        }
        // Highlight features
        if (this.props.identifyResults !== prevProps.identifyResults || this.state.selectedLayer !== prevState.selectedLayer || this.props.showHighlight !== prevProps.showHighlight) {
            if (!this.props.showHighlight) {
                this.props.removeLayer(this.selectionLayerId);
            } else if (this.props.highlightAllResults && this.props.showHighlight) {
                const results = this.state.selectedLayer !== '' ? {[this.state.selectedLayer]: this.props.identifyResults[this.state.selectedLayer]} : this.props.identifyResults;
                const layer = {
                    id: this.selectionLayerId,
                    role: LayerRole.SELECTION
                };
                this.props.addLayerFeatures(layer, Object.values(results).flat(), true);
            }
        }
        // Update table selection
        if (this.props.identifyResults !== prevProps.identifyResults) {
            this.setState(state => {
                const newTableSelection = {...state.tableSelection};
                Object.entries(this.props.identifyResults).forEach(([key, features]) => {
                    if (key in newTableSelection) {
                        const featureIds = features.reduce((res, feature) => {
                            res.add(feature.id);
                            return res;
                        }, new Set());
                        newTableSelection[key] = Object.fromEntries(Object.entries(newTableSelection[key]).filter(([fid, feature]) => featureIds.has(fid)));
                    }
                });
                this.setState({tableSelection: newTableSelection});
            });
        }
        // Update current result highlighting
        if (this.state.currentResult !== prevState.currentResult || this.props.showHighlight !== prevProps.showHighlight || this.state.tableSelection !== prevState.tableSelection) {
            this.setHighlightedFeatures(null);
        }
        // Update page size when toggling multi-view
        if (this.state.multiViewEnabled !== prevState.multiViewEnabled) {
            this.computePageSize(this.bodyEl.getBoundingClientRect());
        }
    }
    componentWillUnmount() {
        this.props.removeLayer(this.selectionLayerId);
        MapUtils.removeUnmanagedLayer(this.highlightLayer);
    }
    getCurrentResultFeature = () => {
        return this.props.identifyResults[this.state.currentResult?.layerid]?.find?.(feature => feature.id === this.state.currentResult.featureid) ?? null;
    };
    onResultsUpdated = (prevResults) => {
        this.setState(state => {
            const prevLayers = new Set(Object.keys(prevResults));
            const layers = new Set(Object.keys(this.props.identifyResults));
            const resultIds = new Set(Object.entries(this.props.identifyResults).map(([layerid, features]) => {
                return features.map(f => `${layerid}${f.id}`);
            }).flat());
            let currentResult = state.currentResult;
            if (this.props.resultDisplayMode === "tree") {
                // Set current result if only one result available
                if (layers.size === 1 && this.props.identifyResults[[...layers][0]].length === 1) {
                    currentResult = {
                        layerid: [...layers][0],
                        featureid: this.props.identifyResults[[...layers][0]][0].id
                    };
                } else if (!this.props.identifyResults[currentResult?.layerid]?.find?.(f => f.id === currentResult.featureid)) {
                    currentResult = null;
                }
            }
            // If identified layers change, recollect the feature reports. There might be a new layer which has since been added
            let reports = state.reports;
            if (prevLayers.size !== layers.size || !([...layers].every(x => prevLayers.has(x)))) {
                reports = LayerUtils.collectFeatureReports(this.props.layers);
            }
            // Adjust state for removed layers/features
            let selectedLayer = state.selectedLayer;
            if (!(selectedLayer in this.props.identifyResults)) {
                selectedLayer = '';
            }
            const selectedResults = state.selectedResults.filtered(x => resultIds.has(x));
            const expandedResults = state.expandedResults.filtered(x => resultIds.has(x));
            const collapsedLayers = state.collapsedLayers.filtered(x => layers.has(x));
            return {currentResult, reports, selectedLayer, selectedResults, expandedResults, collapsedLayers};
        });
    };
    setHighlightedFeatures = (features) => {
        if (!this.props.showHighlight) {
            MapUtils.removeUnmanagedLayer(this.highlightLayer);
            this.highlightLayer = null;
            return;
        }
        if (isEmpty(features)) {
            if (!isEmpty(this.state.tableSelection)) {
                features = Object.values(this.state.tableSelection).map(sel => Object.values(sel)).flat();
            } else if (this.state.currentResult) {
                features = [this.getCurrentResultFeature()];
            }
        }
        if (!isEmpty(features)) {
            features = features.filter(f => f.geometry).map(f => ({id: f.id, geometry: f.geometry}));
            this.highlightLayer = MapUtils.addUnmanagedLayer({
                features, styleOptions: defaultHighlightStyle(), zIndex: 1001
            }, this.highlightLayer);
        } else {
            MapUtils.removeUnmanagedLayer(this.highlightLayer);
            this.highlightLayer = null;
        }
    };
    removeResultLayer = (layerid) => {
        const newResults = {...this.props.identifyResults};
        delete newResults[layerid];
        this.props.resultsChanged(newResults);
    };
    removeResult = (layerid, feature) => {
        const newResults = {...this.props.identifyResults};
        newResults[layerid] = newResults[layerid].filter(item => item !== feature);
        if (isEmpty(newResults[layerid])) {
            delete newResults[layerid];
        }
        this.props.resultsChanged(newResults);
    };
    exportResults = (clipboard = false) => {
        const filteredResults = {};
        if (this.state.selectedResults.size() > 0) {
            this.state.selectedResults.entries().forEach(key => {
                const [layerid, featureid] = key.split("$");
                if (!filteredResults[layerid]) {
                    filteredResults[layerid] = [];
                }
                filteredResults[layerid].push(this.props.identifyResults[layerid].find(feature => feature.id === featureid));
            });
        } else {
            const results = this.state.selectedLayer !== '' ? {[this.state.selectedLayer]: this.props.identifyResults[this.state.selectedLayer]} : this.props.identifyResults;
            Object.keys(results).map(layerid => {
                if (isEmpty(results[layerid])) {
                    return;
                } else if (!isEmpty(this.state.tableSelection[layerid])) {
                    filteredResults[layerid] = Object.values(this.state.tableSelection[layerid]);
                } else {
                    filteredResults[layerid] = results[layerid];
                }
            });
        }
        this.export(filteredResults, clipboard);
    };
    exportResultLayer = (layer) => {
        this.export({[layer]: this.props.identifyResults[layer]});
    };
    exportResult = (layer, result) => {
        this.export({[layer]: [result]});
    };
    export = (json, clipboard = false) => {
        const exporter = this.getCurrentExporter(this.getExporters());
        if (exporter) {
            if (!this.props.exportGeometry) {
                json = Object.entries(json).reduce((res, [layerId, features]) => (
                    {...res, [layerId]: features.map(feature => MiscUtils.objectOmit(feature, ['geometry']))}
                ), {});
            }
            exporter.export(json, (result) => {
                if (clipboard && exporter.allowClipboard) {
                    navigator.clipboard.writeText(result.data);
                } else {
                    FileSaver.saveAs(new Blob([result.data], {type: result.type}), result.filename);
                }
            });
        }
    };
    renderResultTree = () => {
        const exportEnabled = this.getExporters().length > 0;
        return (<div className="identify-results-tree" ref={el => { this.resultsTreeRef = el; }} style={{maxHeight: this.state.currentResult ? '10em' : 'initial'}}>
            {Object.entries(this.props.identifyResults).map(([layerid, features]) => {
                if (features.length === 0) {
                    return null;
                }
                return (
                    <div key={layerid}>
                        <div className="identify-results-tree-entry"
                            onMouseEnter={() => this.setHighlightedFeatures(features)}
                            onMouseLeave={() => this.setHighlightedFeatures(null)}
                        >
                            <span onClick={() => this.toggleExpanded(layerid)}>
                                <Icon icon={this.state.collapsedLayers.has(layerid) ? "expand" : "collapse"} /> {features[0].layertitle}
                            </span>
                            {exportEnabled ? (<Icon className="identify-export-result" icon="export" onClick={() => this.exportResultLayer(layerid)} />) : null}
                            <Icon className="identify-remove-result" icon="trash" onClick={() => this.removeResultLayer(layerid)} />
                        </div>
                        {this.state.collapsedLayers.has(layerid) ? null : (
                            <div className="identify-results-tree-entries">
                                {features.map(feature => {
                                    // this.renderResult(layername, result)
                                    const ref = this.state.currentResult === feature && this.scrollIntoView ? el => { this.currentResultElRef = el; } : null;
                                    const active = this.state.currentResult?.featureid === feature.id && this.state.currentResult?.layerid === layerid;
                                    return (
                                        <div className="identify-results-tree-entry" key={feature.id}
                                            onMouseEnter={() => this.setHighlightedFeatures([feature])}
                                            onMouseLeave={() => this.setHighlightedFeatures(null)}
                                        >
                                            <span className={active ? "identify-results-tree-entry-active" : ""} onClick={()=> this.setCurrentResult(layerid, feature.id)} ref={ref}>
                                                {feature.displayname}
                                                {this.state.selectedResults.has(layerid + "$" + feature.id) ? (<Icon icon="pin" />) : null}
                                            </span>
                                            {exportEnabled ? (<Icon className="identify-export-result" icon="export" onClick={() => this.exportResult(layerid, feature)} />) : null}
                                            <Icon className="identify-remove-result" icon="trash" onClick={() => this.removeResult(layerid, feature)} />
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>);
    };
    toggleExpanded = (layerid) => {
        this.setState(state => ({
            collapsedLayers: state.collapsedLayers.toggle(layerid),
            currentResult: state.currentResult?.layerid === layerid ? null : state.currentResult
        }));
    };
    setCurrentResult = (layerid, featureid) => {
        if (this.state.currentResult?.layerid === layerid && this.state.currentResult?.featureid === featureid) {
            this.setState({currentResult: null});
        } else {
            this.setState({currentResult: {layerid, featureid}});
            this.scrollIntoView = true;
        }
    };
    renderResultAttributes = (layerid, feature) => {
        if (!feature) {
            return null;
        }
        const key = layerid + "$" + feature.id;
        const expanded = this.state.expandedResults.has(key);
        const selected = this.state.selectedResults.has(key);
        const editable = ConfigUtils.havePlugin("Editing") && this.props.editConfigs[feature.wms_name]?.[feature.layername];
        const beforeTitleControls = this.memoizer.memoize(
            "beforeTitleControls:" + key,
            {expanded, selected},
            () => ([
                this.props.collapsible && {
                    icon: expanded ? "triangle-down" : "triangle-right",
                    onClick: this.toggleExpandedResult
                },
                this.props.enableCompare && {
                    icon: selected ? "checked" : "unchecked",
                    onClick: this.toggleSelectedResult,
                    className: "identify-result-checkbox",
                    title: LocaleUtils.tr("identify.selectforcompare")
                }
            ].filter(Boolean))
        );
        const afterTitleControls = this.memoizer.memoize(
            "afterTitleControls: " + key,
            {feature, editable},
            () => ([
                (feature.bbox && feature.crs) && {
                    icon: "zoom",
                    onClick: (layerid_, feature_) => this.zoomTo({[layerid_]: [feature_]}),
                    title: LocaleUtils.tr("identify.zoomtofeature")
                },
                editable && {
                    icon: "editing",
                    onClick: this.editLayer,
                    title: LocaleUtils.tr("identify.editform")
                },
                {
                    icon: "info-sign",
                    onClick: this.showLayerInfo,
                    title: LocaleUtils.tr("identify.layerinfo")
                },
                {
                    icon: "trash",
                    onClick: this.removeResult,
                    title: LocaleUtils.tr("identify.removeresult")
                }
            ].filter(Boolean))
        );
        return (
            <IdentifyResult
                afterTitleControls={afterTitleControls}
                beforeTitleControls={beforeTitleControls}
                collapsed={this.props.collapsible && !expanded}
                feature={feature}
                featureReports={this.state.reports[layerid]}
                key={key}
                layerid={layerid}
                longAttributesDisplay={this.props.longAttributesDisplay}
                setHighlightedFeatures={this.setHighlightedFeatures}
                showAttributeCopyButton={this.props.showAttributeCopyButton}
                showLayerTitles={this.props.showLayerTitles}
                skipEmptyFeatureAttributes={this.props.skipEmptyFeatureAttributes}
            />
        );
    };
    toggleExpandedResult = (layerid, feature) => {
        const key = layerid + "$" + feature.id;
        this.setState(state => ({expandedResults: state.expandedResults.toggle(key)}));
    };
    toggleSelectedResult = (layerid, feature) => {
        const key = layerid + "$" + feature.id;
        this.setState(state => {
            const selectedResults = state.selectedResults.toggle(key);
            return {
                selectedResults: selectedResults,
                compareEnabled: selectedResults.size > 1
            };
        });
    };
    renderResultsTable = () => {
        return (
            <div className="identify-results-tables">
                {Object.entries(this.props.identifyResults).map(([layerid, features]) => {
                    if (features.length === 0 || (this.state.selectedLayer && layerid !== this.state.selectedLayer)) {
                        return null;
                    }

                    const fields = {};
                    features.map(feature => {
                        Object.entries(feature.properties).map(([attr, value]) => {
                            if (!(attr in fields) && !['htmlContent', 'htmlContentInline'].includes(attr)) {
                                fields[attr] = {id: attr, name: attr};
                            }
                        });
                    });
                    const haveSel = !isEmpty(this.state.tableSelection[layerid]);
                    const buttons = [
                        {key: "Zoom", icon: "zoom", tooltip: LocaleUtils.tr("identify.zoom")},
                        {key: "Export", icon: "export", tooltip: LocaleUtils.tr("identify.exportobjects")},
                        {key: "Delete", icon: haveSel ? "trash_checked" : "trash", tooltip: LocaleUtils.tr("identify.removeresults")}
                    ];
                    return (
                        <div className="identify-results-table-container" key={layerid}>
                            <div className="identify-results-table-titlebar">
                                <Icon
                                    icon={this.state.collapsedLayers.has(layerid) ? "expand" : "collapse"}
                                    onClick={() => this.setState(state => ({collapsedLayers: state.collapsedLayers.toggle(layerid)}))}
                                />
                                <span>{features[0].layertitle} ({features.length})</span>
                                <ButtonBar buttons={buttons} onClick={action => this.tableAction(layerid, action)} />
                            </div>
                            {!this.state.collapsedLayers.has(layerid) ? (
                                <FeaturesTable allowSelectAll
                                    features={features} fields={Object.values(fields)} hideIdColumn
                                    hoverChanged={this.setHoveredFeature} renderField={this.renderTableField}
                                    selection={this.state.tableSelection[layerid] ?? {}}
                                    selectionChanged={(sel) => this.setTableSelection(sel, layerid)}
                                />
                            ) : null}
                        </div>
                    );
                })}
            </div>
        );
    };
    setTableSelection = (sel, layerid) => {
        this.setState(state => {
            const newTableSelection = {...state.tableSelection};
            if (!isEmpty(sel)) {
                newTableSelection[layerid] = sel;
            } else {
                delete newTableSelection[layerid];
            }
            return {tableSelection: newTableSelection};
        });
    };
    setHoveredFeature = (feature) => {
        this.setHighlightedFeatures(feature ? [feature] : null);
    };
    renderTableField = (feature, field) => {
        return (
            <IdentifyAttribute
                attrName={field.name} attrValue={feature.properties[field.name]}
                feature={feature} layer={feature.layername}
            />
        );
    };
    tableAction = (layerid, action) => {
        if (action === "Zoom") {
            const features = isEmpty(this.state.tableSelection[layerid]) ? this.props.identifyResults[layerid] : Object.values(this.state.tableSelection[layerid]);
            this.zoomTo({[layerid]: features});
        } else if (action === "Export") {
            const features = isEmpty(this.state.tableSelection[layerid]) ? this.props.identifyResults[layerid] : Object.values(this.state.tableSelection[layerid]);
            this.export({layerid: features});
        } else if (action === "Delete") {
            this.setState(state => {
                const selection = state.tableSelection[layerid];
                const newResults = {...this.props.identifyResults};
                newResults[layerid] = !isEmpty(selection) ? newResults[layerid].filter(f => !(f.id in selection)) : [];
                if (isEmpty(newResults[layerid])) {
                    delete newResults[layerid];
                }
                this.props.resultsChanged(newResults);
            });
        }
    };
    render() {
        let body = null;
        const results = this.state.selectedLayer !== '' ? {[this.state.selectedLayer]: this.props.identifyResults[this.state.selectedLayer]} : this.props.identifyResults;
        const flatResults = Object.entries(results).map(([layerid, features]) => features.map(feature => ([layerid, feature]))).flat();
        if (this.state.compareEnabled) {
            const style = {
                gridTemplateColumns: `repeat(auto-fit, minmax(${this.props.resultGridSize - 2}px, 1fr))`
            };
            body = (
                <div className="identify-compare-results" style={style}>
                    {this.state.selectedResults.entries().map(key => {
                        const [layerid, featureid] = key.split("$");
                        const feature = this.props.identifyResults[layerid].find(f => f.id === featureid);
                        return this.renderResultAttributes(layerid, feature);
                    })}
                </div>
            );
        } else if (this.props.resultDisplayMode === 'tree') {
            body = (
                <div className="identify-tree-results">
                    {this.renderResultTree()}
                    {this.renderResultAttributes(this.state.currentResult?.layerid, this.getCurrentResultFeature())}
                </div>
            );
        } else if (this.props.resultDisplayMode === 'flat') {
            body = (
                <div className="identify-flat-results">
                    {Object.entries(results).map(([layerid, features]) => features.map(feature => (
                        this.renderResultAttributes(layerid, feature)
                    )))}
                </div>
            );
        } else if (this.props.resultDisplayMode === 'paginated') {
            if (this.state.multiViewEnabled) {
                const pageResults = flatResults.slice(this.state.currentPage * this.state.pageSize, (this.state.currentPage + 1) * this.state.pageSize);
                const style = {
                    gridTemplateColumns: `repeat(auto-fit, minmax(${this.props.resultGridSize - 2}px, 1fr))`
                };
                body = (
                    <div className="identify-compare-results" style={style}>
                        {pageResults.map(([layerid, feature]) => (
                            this.renderResultAttributes(layerid, feature)
                        ))}
                    </div>
                );
            } else if (this.state.currentPage < flatResults.length) {
                const [layerid, feature] = flatResults[this.state.currentPage];
                body = (
                    <div className="identify-flat-results">
                        {this.renderResultAttributes(layerid, feature)}
                    </div>
                );
            }
        } else if (this.props.resultDisplayMode === 'table') {
            body = this.renderResultsTable();
        }
        return (
            <div className="identify-body" ref={this.initBody}>
                {body}
                {flatResults.length > 0 ? this.renderToolbar(flatResults) : null}
            </div>
        );
    }
    initBody = (el) => {
        if (el) {
            // HACK to trigger an additional repaint, since Safari/Chrome on iOS render the element cut off the first time
            el.style.background = 'inherit';
            const resizeObserver = new ResizeObserver(entries => {
                const contentRectEntry = entries.find(entry => entry.contentRect);
                if (contentRectEntry) {
                    this.computePageSize(contentRectEntry.contentRect);
                }
            });
            resizeObserver.observe(el);
            this.bodyEl = el;
        }
    };
    computePageSize = (rect) => {
        const s = 2 * this.props.resultGridSize;
        if (this.state.multiViewEnabled && (rect.height >= s || rect.width >= s)) {
            this.setState({pageSize: rect.height >= s && rect.width >= s ? 4 : 2, currentPage: 0});
        } else {
            this.setState({pageSize: 1});
        }
    };
    renderToolbar = (results) => {
        const resultCount = results.length;
        const toggleButton = (key, icon, disabled, tooltip = undefined) => (
            <Button disabled={disabled} onClick={() => this.setState(state => ({[key]: !state[key]}))} pressed={this.state[key]} title={tooltip}><Icon icon={icon} /></Button>
        );
        let infoLabel = null;
        if (this.state.compareEnabled) {
            infoLabel = (<span>{LocaleUtils.tr("identify.comparing", this.state.selectedResults.size())}</span>);
        } else {
            infoLabel = (<span>{LocaleUtils.tr("identify.featurecount", resultCount)}</span>);
        }
        const checkedPages = results.reduce((res, entry, idx) => {
            if (this.state.selectedResults.has(entry[0] + "$" + entry[1].id)) {
                return [...res, Math.floor(idx / this.state.pageSize)];
            }
            return res;
        }, []);
        const enabledSettings = {
            showLayerSelector: this.props.showLayerSelector,
            paginatedDisplayMode: this.props.resultDisplayMode === 'paginated',
            exportEnabled: this.getExporters().length > 0,
            reportsEnabled: this.props.enableAggregatedReports && Object.keys(this.state.reports).length > 0
        };
        const haveSettings = Object.values(enabledSettings).find(Boolean) !== undefined;
        return (
            <div className="identify-toolbar">
                {haveSettings ? toggleButton("settingsMenu", "cog", false) : null}
                {this.state.settingsMenu ? this.renderSettingsMenu(enabledSettings) : null}
                {this.props.enableCompare && this.props.resultDisplayMode !== "table" ? toggleButton("compareEnabled", "compare", this.state.selectedResults.size() < 2, LocaleUtils.tr("identify.compare")) : null}
                {this.props.showZoomToResults && (
                    <Button onClick={() => this.zoomTo(this.props.identifyResults)} title={LocaleUtils.tr("identify.zoom")}><Icon icon="zoom" /></Button>
                )}
                <span className="identify-toolbar-spacer" />
                {infoLabel}
                <span className="identify-toolbar-spacer" />
                {this.props.resultDisplayMode === 'paginated' && !this.state.compareEnabled ? (
                    <NavBar currentPage={this.state.currentPage} nPages={Math.ceil(resultCount / this.state.pageSize)} pageChanged={page => this.setState({currentPage: page})} pageSizes={[1]} selectedPages={checkedPages} />
                ) : null}
            </div>
        );
    };
    renderSettingsMenu = (enabledSettings) => {
        const exporters = this.getExporters();
        const currentExporter = this.getCurrentExporter(exporters);
        const clipboardExportDisabled = currentExporter?.allowClipboard !== true;
        const [layerUrl, layerName] = this.state.selectedLayer.split('#');
        const match = LayerUtils.searchLayer(this.props.layers, 'url', layerUrl, 'name', layerName);
        const haveAttributeTable = (
            this.props.showAttributeTableLink && ConfigUtils.havePlugin("AttributeTable") &&
            match && this.props.editConfigs[match.layer.wms_name]?.[match.sublayer.name]
        );
        return (
            <div className="identify-settings-menu">
                <table>
                    <tbody>
                        {enabledSettings.showLayerSelector ? (
                            <tr>
                                <td>{LocaleUtils.tr("identify.results")}:</td>
                                <td>
                                    <div className="controlgroup">
                                        <select className="controlgroup-expanditem" onChange={ev => this.setSelectedLayer(ev.target.value)} value={this.state.selectedLayer}>
                                            <option value=''>{LocaleUtils.tr("identify.layerall")}</option>
                                            {Object.keys(this.props.identifyResults).filter(key => this.props.identifyResults[key].length).map(
                                                layer => (
                                                    <option key={layer} value={layer}>
                                                        {this.props.identifyResults[layer][0].layertitle}
                                                    </option>
                                                ))}
                                        </select>
                                        {haveAttributeTable ? (
                                            <Button onClick={() => this.openResultsInAttributeTable(match)} title={LocaleUtils.tr("common.openinattributetable")}>
                                                <Icon icon="editing" />
                                            </Button>
                                        ) : null}
                                    </div>
                                </td>
                            </tr>
                        ) : null}
                        {enabledSettings.paginatedDisplayMode ? (
                            <tr>
                                <td>{LocaleUtils.tr("identify.multiview")}</td>
                                <td>
                                    <ToggleSwitch
                                        active={this.state.multiViewEnabled}
                                        onChange={(active) => this.setState({multiViewEnabled: active, currentPage: 0})} />
                                </td>
                            </tr>
                        ) : null}
                        {enabledSettings.exportEnabled ? (
                            <tr>
                                <td>{LocaleUtils.tr("common.export")}:</td>
                                <td>
                                    <div className="controlgroup">
                                        <select className="controlgroup-expanditem" onChange={ev => this.setState({exportFormat: ev.target.value})} value={currentExporter?.id}>
                                            {exporters.map(exporter => (
                                                <option key={exporter.id} value={exporter.id}>{exporter.title ?? LocaleUtils.tr(exporter.titleMsgId)}</option>
                                            ))}
                                        </select>
                                        <Button onClick={() => this.exportResults()} title={LocaleUtils.tr("common.download")}>
                                            <Icon icon="export" />
                                        </Button>
                                        <Button disabled={clipboardExportDisabled} onClick={() => this.exportResults(true)} title={LocaleUtils.tr("identify.clipboard")}>
                                            <Icon icon="copy" />
                                        </Button>
                                    </div>
                                </td>
                            </tr>
                        ) : null}
                        {enabledSettings.reportsEnabled ? (
                            <tr>
                                <td>{LocaleUtils.tr("identify.aggregatedreport")}:</td>
                                <td>
                                    <div className="controlgroup">
                                        <select className="controlgroup-expanditem" onChange={ev => this.setState({selectedAggregatedReport: ev.target.value})} value={this.state.selectedAggregatedReport}>
                                            <option disabled value=''>{LocaleUtils.tr("identify.selectreport")}</option>
                                            {Object.entries(this.state.reports).map(([layername, reports]) => {
                                                return reports.map((report, idx) => (
                                                    <option key={layername + "::" + idx} value={layername + "::" + idx}>{report.title}</option>
                                                ));
                                            })}
                                        </select>
                                        <Button
                                            disabled={!this.state.selectedAggregatedReport || this.state.generatingReport}
                                            onClick={this.downloadAggregatedReport}
                                        >
                                            {this.state.generatingReport ? (<Spinner />) : (<Icon icon="report" />)}
                                        </Button>
                                    </div>
                                </td>
                            </tr>
                        ) : null}
                    </tbody>
                </table>
            </div>
        );
    };
    setSelectedLayer = (layer) => {
        this.setState(state => {
            let newSelectedResults = state.selectedResults;
            if (layer !== '') {
                newSelectedResults = state.selectedResults.filtered(key => key.startsWith(layer + "$"));
            }
            return {
                selectedResults: newSelectedResults,
                selectedLayer: layer
            };
        });
    };
    // Exporters offered for the current results, restricted and ordered by enableExport. Empty if export is disabled
    getExporters = () => {
        const enableExport = this.props.enableExport;
        if (enableExport !== true && isEmpty(enableExport)) {
            return [];
        }
        const exporters = [
            ...IdentifyExporters,
            ...Object.values(window.qwc2?.__identifyExportes || [])
        ].filter(exporter => {
            try {
                return !exporter.isAvailable || exporter.isAvailable(this.props.identifyResults);
            } catch (e) {
                // eslint-disable-next-line no-console
                console.warn("Identify exporter isAvailable failed for " + exporter.id, e);
                return false;
            }
        });
        return Array.isArray(enableExport) ? enableExport.map(id => exporters.find(exporter => exporter.id === id)).filter(Boolean) : exporters;
    };
    // Falls back to the first offered exporter if the selected one is not available for the current results
    getCurrentExporter = (exporters) => {
        return exporters.find(exporter => exporter.id === this.state.exportFormat) ?? exporters[0];
    };
    collectFeatureReportTemplates = (entry) => {
        let reports = {};
        if (entry.sublayers) {
            for (const sublayer of entry.sublayers) {
                reports = {...reports, ...this.collectFeatureReportTemplates(sublayer)};
            }
        } else if (entry.featureReport) {
            reports[entry.name] = entry.featureReport;
        }
        return reports;
    };
    findFeatureReportTemplate = (layer) => {
        let reports = {};
        this.props.layers.filter(l => l.role === LayerRole.THEME).forEach(themeLayer => {
            reports = {...reports, ...this.collectFeatureReportTemplates(themeLayer)};
        });
        return reports[layer] || null;
    };
    downloadAggregatedReport = () => {
        const [layername, idx] = this.state.selectedAggregatedReport.split("::");
        const report = this.state.reports[layername][idx];
        const results = this.props.identifyResults[layername];
        const serviceUrl = ConfigUtils.getConfigProp("documentServiceUrl").replace(/\/$/, "");
        const params = {
            feature: results.map(result => result.id).join(","),
            x: results[0].clickPos?.[0],
            y: results[0].clickPos?.[1],
            crs: this.props.mapCrs,
            single_report: report.single_report || false
        };
        this.setState({generatingReport: true});
        const url = serviceUrl + "/" + report.template + "." + (report.format || "pdf");
        Request.get(url, {params, responseType: "arraybuffer"}).then(response => {
            const format = report.format || "pdf";
            const filename = (report.filename || report.title.replace(" ", "_")) + "." + format;
            const mimeType = mime.getType(filename) || "application/octet-stream";
            FileSaver.saveAs(new Blob([response.data], {type: mimeType}), filename);
            this.setState({generatingReport: false});
        }).catch(() => {
            /* eslint-disable-next-line */
            alert(LocaleUtils.tr("identify.reportfail"));
            this.setState({generatingReport: false});
        });
    };
    editLayer = (layerId, feature) => {
        this.props.setCurrentTask("Editing", null, null, {layer: `${feature.wms_name}#${feature.layername}`, featureId: feature.id});
    };
    showLayerInfo = (layerId, feature) => {
        const [layerUrl, layerName] = layerId.split('#');
        const infolayer = feature.layerinfo ?? layerName;
        const match = LayerUtils.searchLayer(this.props.layers, 'url', layerUrl, 'name', infolayer);
        if (match) {
            this.props.setActiveLayerInfo(match.layer, match.sublayer);
        }
    };
    zoomTo = (results) => {
        const bbox = VectorLayerUtils.computeFeaturesBBox(Object.values(results).flat());
        if (bbox) {
            const maxScale = this.props.theme.minSearchScaleDenom || 1000;
            this.props.zoomToExtent(bbox.bounds, bbox.crs, 0, undefined, maxScale);
        }
        Object.keys(results).forEach(layerId => {
            const [layerUrl, layerName] = layerId.split('#');
            const match = LayerUtils.searchLayer(this.props.layers, 'url', layerUrl, 'name', layerName);
            if (match) {
                this.props.changeLayerProperty(match.layer.id, "visibility", true, match.path);
            }
        });
    };
    openResultsInAttributeTable = (match) => {
        const editLayerId = `${match.layer.wms_name}#${match.sublayer.name}`;
        const results = this.props.identifyResults[this.state.selectedLayer];
        const selection = [
            match.sublayer.primary_key,
            'IN',
            results.map(result => result.id)
        ];
        this.props.setCurrentTask("AttributeTable", null, null, {layer: editLayerId, selection});
    };
}

const selector = (state) => ({
    editConfigs: state.layers.editConfigs,
    theme: state.theme.current,
    layers: state.layers.flat,
    mapCrs: state.map.projection
});

export default connect(selector, {
    addLayerFeatures: addLayerFeatures,
    changeLayerProperty: changeLayerProperty,
    removeLayer: removeLayer,
    setActiveLayerInfo: setActiveLayerInfo,
    setCurrentTask: setCurrentTask,
    openExternalUrl: openExternalUrl,
    zoomToExtent: zoomToExtent
})(IdentifyViewer);
