Plugin reference
================

* [API](#api)
* [AttributeTable](#attributetable)
* [Authentication](#authentication)
* [BackgroundSwitcher](#backgroundswitcher)
* [Bookmark](#bookmark)
* [BottomBar](#bottombar)
* [CookiePopup](#cookiepopup)
* [Cyclomedia](#cyclomedia)
* [Editing](#editing)
* [FeatureForm](#featureform)
* [FeatureSearch](#featuresearch)
* [FeatureSelection](#featureselection)
* [GeometryDigitizer](#geometrydigitizer)
* [HeightProfile](#heightprofile)
* [Help](#help)
* [HomeButton](#homebutton)
* [Identify](#identify)
* [LayerCatalog](#layercatalog)
* [LayerTree](#layertree)
* [LocateButton](#locatebutton)
* [Map](#map)
* [MapCompare](#mapcompare)
* [MapCopyright](#mapcopyright)
* [MapDropImport](#mapdropimport)
* [MapExport](#mapexport)
* [MapFilter](#mapfilter)
* [MapInfoTooltip](#mapinfotooltip)
* [MapLegend](#maplegend)
* [MapTip](#maptip)
* [Measure](#measure)
* [NewsPopup](#newspopup)
* [ObjectList](#objectlist)
* [ObliqueView](#obliqueview)
* [OverviewMap](#overviewmap)
* [Panoramax](#panoramax)
* [Portal](#portal)
* [Print](#print)
* [Redlining](#redlining)
* [Reports](#reports)
* [Routing](#routing)
* [ScratchDrawing](#scratchdrawing)
* [SensorThingsTool](#sensorthingstool)
* [ServiceInfo](#serviceinfo)
* [Settings](#settings)
* [Share](#share)
* [StartupMarker](#startupmarker)
* [TaskButton](#taskbutton)
* [ThemeBrowser](#themebrowser)
* [ThemeSwitcher](#themeswitcher)
* [TimeManager](#timemanager)
* [TopBar](#topbar)
* [TourGuide](#tourguide)
* [ValueTool](#valuetool)
* [View3D](#view3d)
* [VisibilityPresets](#visibilitypresets)
* [ZoomButton](#zoombutton)

[Map support plugins](#mapSupportPlugins)

* [EditingSupport](#editingsupport)
* [LocateSupport](#locatesupport)
* [MeasurementSupport](#measurementsupport)
* [RedliningSupport](#redliningsupport)
* [SnappingSupport](#snappingsupport)

[3D Plugins](#plugins3d)

* [BackgroundSwitcher3D](#backgroundswitcher3d)
* [BottomBar3D](#bottombar3d)
* [Compare3D](#compare3d)
* [Draw3D](#draw3d)
* [ExportObjects3D](#exportobjects3d)
* [HideObjects3D](#hideobjects3d)
* [Identify3D](#identify3d)
* [LayerTree3D](#layertree3d)
* [MapCopyright3D](#mapcopyright3d)
* [MapExport3D](#mapexport3d)
* [MapLight3D](#maplight3d)
* [Measure3D](#measure3d)
* [MeasureObjects3D](#measureobjects3d)
* [OverviewMap3D](#overviewmap3d)
* [Settings3D](#settings3d)
* [SunExposure3D](#sunexposure3d)
* [TopBar3D](#topbar3d)
* [Viewshed3D](#viewshed3d)

[Extra Plugins](#extraPlugins)

* [PlotInfoTool](#plotinfotool)

---
## API<a name="api"></a>

Exposes an API for interacting with QWC.

You can interact with the API as soon as the `QWC2ApiReady` event is dispatched.
If you are using the `postMessage` interface, a `QWC2ApiReady` message will be sent to
all origins listed in `allowedMessageOrigins`.

### `postMessage` interface

You can interact with a QWC instance from a parent application either via the `window.qwc2`
interface (see below), if the embedded QWC runs under the same origin as the parent application,
or via [`postMessage`](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage)
if the origins differ. When using `postMessage`, you must register the allowed parent origins
via the `allowedMessageOrigins` config prop. For a QWC embedded in an iframe, a sample call could
then be

```
qwcframe = document.getElementById("qwciframe");
qwcframe.contentWindow.postMessage({
  "method": "zoomToPoint",
  "params": [[2684764, 1247841], 18, "EPSG:2056"]
}, "http://<qwc_hostname>:<port>")
```
You can also post multiple calls at once as follows:
```
qwcframe.contentWindow.postMessage([{
  "method": "zoomToPoint",
  "params": [[2684764, 1247841], 18, "EPSG:2056"]
}, {
  "method": "addMarker",
  "params": ["mymarker", [2684764, 1247841], "Hello world", "EPSG:2056"]
}], "http://<qwc_hostname>:<port>")
```
If you call a method which returns a value, pass a `requestId` and listen to response messages:

```
window.addEventListener("message", (ev) => {
  console.log(ev.data.requestId);
  console.log(ev.data.result);
});
qwcframe.contentWindow.postMessage(
  {"method": "getState", "requestId": "<arbitrary_id_string>"},
  "http://<qwc_hostname>:<port>"
)
```

A list of supported methods will be printed to the console if you run

```
qwcframe.contentWindow.postMessage("help", "http://<qwc_hostname>:<port>")
```

To check the full signature of a method (including default param values), check
the respective action function definitions as referenced in the *`window.qwc2` API*
section below. Note that you can only pass values which can be serialized via
structured clone in the message params.

### Custom plugins

Here is an example of a custom plugin:

```
function registerPlugin() {
    const {React, PropTypes, connect} = window.qwc2.libs;
    const {TaskBar} = window.qwc2.components;

    class CurrentTheme extends React.Component {
        static propTypes = {
            theme: PropTypes.object
        };
        render() {
            return React.createElement(TaskBar, {task: "CurrentTheme"},
                React.createElement(
                    'span', {role: 'body'},
                    `Current theme: ${this.props.theme?.title}`
                )
            );
        }
    }

    const CurrentThemePlugin = connect(state => ({
        theme: state.theme.current
    }))(CurrentTheme);

    window.qwc2.addPlugin("CurrentThemePlugin", CurrentThemePlugin);
}
if (window.qwc2) {
    registerPlugin();
} else {
    window.addEventListener("QWC2ApiReady", registerPlugin);
}
```

*Note*: You can also write the plugin in JSX syntax, and transpile to plain JS using babel.

To load custom plugins in QWC:

- Include the custom plugin code in `index.html`, i.e.

        <script type="text/javascript" src="assets/js/currenttheme.js" ></script>

- Enable the plugin in the plugins block of `config.json`

        {
            "name": "CurrentTheme"
        }

### `window.qwc2` API

The following action functions are exposed in the API:

- [display](https://github.com/qgis/qwc2/blob/master/actions/display.js)
- [editing](https://github.com/qgis/qwc2/blob/master/actions/editing.js)
- [layers](https://github.com/qgis/qwc2/blob/master/actions/layers.js)
- [locate](https://github.com/qgis/qwc2/blob/master/actions/locate.js)
- [map](https://github.com/qgis/qwc2/blob/master/actions/map.js)
- [task](https://github.com/qgis/qwc2/blob/master/actions/task.js)
- [theme](https://github.com/qgis/qwc2/blob/master/actions/theme.js)
- [windows](https://github.com/qgis/qwc2/blob/master/actions/windows.js)

I.e. `setCurrentTask` is available via `window.qwc2.setCurrentTask`.

The following core libraries are accessible via `window.qwc2.libs`:

- `axios` (the viewer's own client instance, see `utils/Request.js`)
- `React`
- `ReactDOM`
- `PropTypes`
- `connect`
- `ol`
- `uuid`
- `url`

The QWC shared components are accessible via `window.qwc2.components`, i.e. `window.qwc2.components.SideBar`.

In addition, the following methods are available on `window.qwc2`:

**addPlugin(name,plugin,translations)**

Add custom plugin

* `name`: An identifier
* `plugin`: The plugin component class
* `translations`: The plugin translation messages: `{"<lang>": {<messages>}, ...}`

**removePlugin(name)**

Remove custom plugin

* `name`: The identifier

**addSearchProvider(name,provider)**

Add a custom search provider

* `name`: The provider name
* `provider`: The search provider object, see [docs.qwc.app](https://docs.qwc.app/master/topics/Search/)

**removeSearchProvider(name)**

Remove a custom search provider

* `name`: The provider name

**addIdentifyAttributeCalculator(name,calcFunc,before)**

Add custom attribute calculator
(i.e. computed attributes which are added to GetFeatureInfo responses).

* `name`: An identifier
* `calcFunc`: The calculator function with signature `function(layer, feature)`
* `before`: Whether to add these computed attributes before the GetFeatureInfo response attributes.

The `calcFunc` should return either a two-enty `[name, value]` pair or a one-value `[value]` array.

**removeIdentifyAttributeCalculator(name)**

Remove custom identify attribute calculator

* `name`: The identifier

**addIdentifyAttributeFormatter(name,fmtFunc)**

Add custom attribute formatter
(i.e. computed attributes which are added to GetFeatureInfo responses).

* `name`: An identifier
* `fmtFunc`: The formatter function with signature `function(name, value, layer, feature)`

The `fmtFunc` should return a string (which may also be a HTML fragment) or a React element.

**removeIdentifyAttributeFormatter(name)**

Remove custom identify attribute formatter

* `name`: The identifier

**addIdentifyExporter(name,exporterConfig)**

Add custom identify exporter

* `name`: An identifier
* `exporterFunc`: The exporter configuration

The exporter configuration is an object of the shape

```
{
   id: "<id>",
   title: "<title>",
   allowClipboard: <true|false>,
   isAvailable: (results) => <true|false>,
   export: (features, callback) => {
     callback({
       data: <blob>, type: "<mimeType>", filename: "<filename>"
     });
   }
 }
```

`isAvailable` is optional. It is called with the current identify results (`{layerId: [features]}`) and
returns `false` to hide the exporter for these results. It can only narrow the formats allowed by `enableExport`.

**removeIdentifyExporter(name)**

Remove identify exporter

* `name`: The identifier

**addExternalLayer(resource,options)**

Convenience method for adding an external layer.

* `resource`: An external resource of the form `wms:<service_url>#<layername>` or `wmts:<capabilities_url>#<layername>`.
* `options`: An object which may contain the following fields:
    * `beforeLayerName`: Insert the new layer before the layer with the specified name. If `null` or the layer does not exist, the layer is inserted on top.
    * `afterLayerName`: Insert the new layer after the layer with the specified name. If `null` or the layer does not exist, the layer is inserted on top.
    * `sublayers`: Whether to import the sublayer structure (`true`) or just a flat layer (`false`).

**drawScratch(geomType,message,drawMultiple,callback,style)**

Deprecated, use `window.qwc2.drawGeometry` instead.

**drawGeometry(geomType,message,callback,options)**

Draw geometries, and return these as GeoJSON to the calling application.

*NOTE*: when calling `drawGeometry` through the `postMessage` interface, omit the `callback` parameter. The response will be sent via the response message.

* `geomType`: `Point`, `LineString`, `Polygon`, `Circle` or `Box`.
* `message`: A descriptive string to display in the tool taskbar.
* `callback`: A `function(result, crs)`, the `result` being an array of GeoJSON features, and `crs` the projection of the feature coordinates.
* `options`: Optional configuration:
    * `drawMultiple`: Whether to allow drawing multiple geometries (default: `false`).
    * `style`: A custom style object to use for the drawn features, in the same format as `DEFAULT_FEATURE_STYLE` in `qwc2/utils/FeatureStyles.js`.
    * `initialFeatures`: Array of initial geometries.
    * `snapping`: Whether snapping is available while drawing (default: `false`).
    * `snappingActive`: Whether snapping is initially active (default: `false`)

**getState()**

Return the current application state.

**get3dSceneContext()**

Return the current 3d view scene context, if a 3D view is active.

**onMapClick(callback)**

Fires the callback on the next click on the map.

*NOTE*: when calling `onMapClick` through the `postMessage` interface, omit the `callback` parameter. The response will be sent via the response message.

## AttributeTable<a name="attributetable"></a>

Display the attribute table of layers in a dialog.

To make a layer available in the attribute table, create a a data resource and matching permissions for it in the `qwc-admin-gui`.

The attribute table works for both read-only as well as read-write data resources.

This plugin queries the dataset via the editing service specified by
`editServiceUrl` in `config.json` (by default the `qwc-data-service`).

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| allowAddForGeometryLayers | `bool` | Whether to allow adding records for datasets which have a geometry column. | `undefined` |
| autoTableLayout | `bool` | Whether to use the automatic table layout algorithm (slower). | `undefined` |
| geometry | `{`<br />`  initialWidth: {number, string  },`<br />`  initialHeight: {number, string  },`<br />`  initialX: {number, string  },`<br />`  initialY: {number, string  },`<br />`  initiallyDocked: bool,`<br />`  side: string,`<br />`}` | Default window geometry with size, position and docking status. Positive position values (including '0') are related to top (InitialY) and left (InitialX), negative values (including '-0') to bottom (InitialY) and right (InitialX).<br />- `initialWidth`: undefined<br />- `initialHeight`: undefined<br />- `initialX`: undefined<br />- `initialY`: undefined<br />- `initiallyDocked`: undefined<br />- `side`: undefined | `{`<br />`    initialWidth: 800,`<br />`    initialHeight: 480,`<br />`    initialX: 0,`<br />`    initialY: 0,`<br />`    initiallyDocked: true,`<br />`    side: 'bottom'`<br />`}` |
| hideIdColumn | `bool` | Whether to hide the id (primary key) column. | `undefined` |
| limitToExtent | `bool` | Whether to limit to the extent by default. | `false` |
| showColumnFilters | `bool` | Whether to show column filter fields. | `true` |
| showEditFormButton | `bool` | Whether to show a button to open the edit form for selected layer. Requires the Editing plugin to be enabled. | `true` |
| showHiddenFields | `bool` | Whether to show hidden fields. | `true` |
| showLimitToExtent | `bool` | Whether to show the "Limit to extent" checkbox | `true` |
| zoomLevel | `number` | The zoom level for zooming to point features. | `1000` |

## Authentication<a name="authentication"></a>

Handles authentication

Invokes the the authentication service specified by `authServiceUrl` in `config.json`.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| clearLayerParam | `bool` | Whether to clear the layer parameter from the URL on login. | `undefined` |
| clearUrlParams | `bool` | Whether to clear all URL parameters on login. | `undefined` |
| idleTimeout | `number` | An idle timeout in seconds after which the user is automatically logged of. | `undefined` |
| logoutTargetUrl | `string` | An URL to redirect to on logout, instead of the viewer URL. | `undefined` |
| requireLogin | `bool` | Whether authentication is required, i.e. the viewer automatically redirects to the login page if no user is authenticated. | `undefined` |
| showLoginUser | `bool` | Whether to display the currently logged in user below the application menu button. | `undefined` |

## BackgroundSwitcher<a name="backgroundswitcher"></a>

Map button for switching the background layer.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| buttonClickAction | `string` | The button click action, either `select` or `cycle`. | `'select'` |
| buttonDisplayMode | `string` | The button display mode, either `button` or `thumbnail`. | `'button'` |
| position | `number` | The position slot index of the map button, from the bottom (0: bottom slot). | `0` |
| showGroupThumbnails | `bool` | Whether to show the thumbnails of the group children when hovering a group item. | `undefined` |
| showOpacitySlider | `bool` | Whether to show a slider to control the background opacity. | `true` |

## Bookmark<a name="bookmark"></a>

Allows managing user bookmarks which are storing the current view, including the location and zoom level.

Bookmarks are only allowed for authenticated users.

Requires `permalinkServiceUrl` to point to a `qwc-permalink-service`.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| openOnClick | `bool` | Whether to directly open the bookmark on click / middle click, instead of showing dedicated open buttons. | `undefined` |
| side | `string` | The side of the application on which to display the sidebar. | `'right'` |

## BottomBar<a name="bottombar"></a>

Bottom bar, displaying mouse coordinate, scale, etc.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| additionalBottomBarLinks | `[{`<br />`  label: string,`<br />`  labelMsgId: string,`<br />`  side: string,`<br />`  url: string,`<br />`  urlTarget: string,`<br />`  icon: string,`<br />`}]` | Additional bottombar links.`side` can be `left` or `right` (default). | `undefined` |
| coordinateFormatter | `func` | Custom coordinate formatter, as `(coordinate, crs) => string`. | `undefined` |
| displayCoordinates | `bool` | Whether to display the coordinates in the bottom bar. | `true` |
| displayNavHistory | `bool` | Whether to display the map navigation history controls. | `true` |
| displayQuickSelectDropdown | `bool` | Whether to show a quick-select dropdown for bookmarks and visibility presets of the currently active theme. | `false` |
| displayScalebar | `bool` | Whether to display the scalebar in the bottom bar. | `true` |
| displayScales | `bool` | Whether to display the scale in the bottom bar. | `true` |
| scalebarOptions | `object` | See [OpenLayers API doc](https://openlayers.org/en/latest/apidoc/module-ol_control_ScaleLine-ScaleLine.html) | `undefined` |
| termsUrl | `string` | The URL of the terms label anchor. | `undefined` |
| termsUrlIcon | `string` | Icon of the terms inline window. Relevant only when `termsUrlTarget` is `iframe`. | `undefined` |
| termsUrlTarget | `string` | The target where to open the terms URL. If `iframe`, it will be displayed in an inline window, otherwise in a new tab. You can also use the `:iframedialog:<dialogname>:<options>` syntax to set up the inline window. | `undefined` |
| viewertitleUrl | `string` | The URL of the viewer title label anchor. | `undefined` |
| viewertitleUrlIcon | `string` | Icon of the viewer title inline window. Relevant only when `viewertitleUrl` is `iframe`. | `undefined` |
| viewertitleUrlTarget | `string` | The target where to open the viewer title URL. If `iframe`, it will be displayed in an inline window, otherwise in a new tab. You can also use the `:iframedialog:<dialogname>:<options>` syntax to set up the inline window. | `undefined` |

## CookiePopup<a name="cookiepopup"></a>

A simple popup to notify that cookies are used.

## Cyclomedia<a name="cyclomedia"></a>

Cyclomedia integration for QWC2.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| apikey | `string` | The Cyclomedia API key | `undefined` |
| clientId | `string` | OAuth client ID. | `undefined` |
| credentialUserInfoFields | `{`<br />`  username: string,`<br />`  password: string,`<br />`}` | Fields from user_infos which contain username and password which will be pre-inserted into the login form.<br />- `username`: undefined<br />- `password`: undefined | `undefined` |
| cyclomediaVersion | `string` | The cyclomedia version. | `'25.7'` |
| displayMeasurements | `bool` | Whether to display Cyclomedia measurement geometries on the map. | `true` |
| geometry | `{`<br />`  initialWidth: {number, string  },`<br />`  initialHeight: {number, string  },`<br />`  initialX: {number, string  },`<br />`  initialY: {number, string  },`<br />`  initiallyDocked: bool,`<br />`  side: string,`<br />`}` | Default window geometry with size, position and docking status. Positive position values (including '0') are related to top (InitialY) and left (InitialX), negative values (including '-0') to bottom (InitialY) and right (InitialX).<br />- `initialWidth`: undefined<br />- `initialHeight`: undefined<br />- `initialX`: undefined<br />- `initialY`: undefined<br />- `initiallyDocked`: undefined<br />- `side`: undefined | `{`<br />`    initialWidth: 480,`<br />`    initialHeight: 640,`<br />`    initialX: 0,`<br />`    initialY: 0,`<br />`    initiallyDocked: false,`<br />`    side: 'left'`<br />`}` |
| loginRedirectUri | `string` | The relative path to the redirect login handling of oauth. | `undefined` |
| logoutRedirectUri | `string` | The relative path to the redirect logout handling of oauth. | `undefined` |
| maxMapScale | `number` | The maximum map scale above which the recordings WFS won't be displayed. | `5000` |
| projection | `string` | The projection to use for Cyclomedia. | `'EPSG:3857'` |

## Editing<a name="editing"></a>

Allows editing geometries and attributes of datasets.

The attribute form is generated from the QGIS attribute form configuration.

This plugin queries the dataset via the editing service specified by
`editServiceUrl` in `config.json` (by default the `qwc-data-service`).

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| allowCloneGeometry | `bool` | Whether to enable the "Clone existing geometry" functionality. | `true` |
| omitReadOnlyDatasets | `bool` | Whether to omit read only datasets from the dataset selection menu. | `undefined` |
| showAttributeTableButton | `bool` | Whether to show a button to open the AttributeTable (if the plugin is available). | `true` |
| side | `string` | The side of the application on which to display the sidebar. | `'right'` |
| snapping | `bool` | Whether snapping is available when editing. | `true` |
| snappingActive | `{bool, string, array}` | Whether snapping is enabled by default when editing.<br /> Either `edge`, `vertex`, `intersection`, `perpendicular`, a combination of these as an array, or `false` or `true` (i.e. all snapping modes disabled or enabled). | `true` |
| width | `string` | The default width of the editing sidebar, as a CSS width string. | `"30em"` |

## FeatureForm<a name="featureform"></a>

Displays queried feature attributes in a form.

The attribute form is generated from the QGIS attribute form configuration.

This plugin queries the feature via the editing service specified by
`editServiceUrl` in `config.json` (by default the `qwc-data-service`), rather than over WMS
GetFeatureInfo like the `Identify` plugin.

You need to create and permit `Data` resources for datasets which should be queryable via `FeatureForm`.
If the dataset it editable, the feature attributes can be edited directly in the displayed form.

Can be used as default identify tool by setting `"identifyTool": "FeatureForm"` in `config.json`.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| exitTaskOnResultsClose | `bool` | Whether to clear the task when the results window is closed. | `undefined` |
| geometry | `{`<br />`  initialWidth: {number, string  },`<br />`  initialHeight: {number, string  },`<br />`  initialX: {number, string  },`<br />`  initialY: {number, string  },`<br />`  initiallyDocked: bool,`<br />`  side: string,`<br />`}` | Default window geometry with size, position and docking status. Positive position values (including '0') are related to top (InitialY) and left (InitialX), negative values (including '-0') to bottom (InitialY) and right (InitialX).<br />- `initialWidth`: undefined<br />- `initialHeight`: undefined<br />- `initialX`: undefined<br />- `initialY`: undefined<br />- `initiallyDocked`: undefined<br />- `side`: undefined | `{`<br />`    initialWidth: 320,`<br />`    initialHeight: 480,`<br />`    initialX: 0,`<br />`    initialY: 0,`<br />`    initiallyDocked: false,`<br />`    side: 'left'`<br />`}` |

## FeatureSearch<a name="featuresearch"></a>

Displays a dialog with a search form for configured QGIS feature searches with one or more input fields.

See [Configuring the QGIS feature search](../../topics/Search/#configuring-the-qgis-feature-search).

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| enableExport | `{bool, array}` | Whether to enable the export functionality. Either `true|false` or a list of single allowed formats (builtin formats: `json`, `geojson`, `csv`, `csvzip`, `shapefile`, `xlsx`). If a list is provided, the export formats will be sorted according to that list, and the default format will be the first format of the list. | `true` |
| showZoomToResults | `bool` | Show zoom to all results button. | `undefined` |
| side | `string` | The side of the application on which to display the sidebar. | `'right'` |

## FeatureSelection<a name="featureselection"></a>

Displays queried feature attributes.

This plugin offers basically the same functionality as the Identify plugin, but as dedicated tool.
In particular with `clearResultsOnClose: false`, it allows managing a persistent list of selected features,
while still allowing to transiently identify features with the Identify plugin.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| appendResultsByDefault | `bool` | Whether to append results by default (without having to press `CTRL` when clicking). | `undefined` |
| availableRegionModes | `[string]` | Available region identify modes. | `['Region', 'Radius', 'Circle', 'Rectangle']` |
| clearResultsOnClose | `bool` | Whether to clear the identify results when exiting the identify tool. | `true` |
| enableAggregatedReports | `bool` | Whether to enable the aggregated report download button. | `true` |
| enableCompare | `bool` | Whether to enable the possibility select results for comparison. | `true` |
| enableExport | `{bool, array}` | Whether to enable the export functionality. Either `true|false` or a list of single allowed formats (builtin formats: `json`, `geojson`, `csv`, `csvzip`, `shapefile`, `xlsx`). If a list is provided, the export formats will be sorted according to that list, and the default format will be the first format of the list. | `true` |
| exitTaskOnResultsClose | `bool` | Whether to clear the task when the results window is closed. | `undefined` |
| exportGeometry | `bool` | Whether to include the geometry in exported features. Default: `true`. | `true` |
| geometry | `{`<br />`  initialWidth: {number, string  },`<br />`  initialHeight: {number, string  },`<br />`  initialX: {number, string  },`<br />`  initialY: {number, string  },`<br />`  initiallyDocked: bool,`<br />`  side: string,`<br />`  minimizeable: bool,`<br />`}` | Default window geometry with size, position and docking status. Positive position values (including '0') are related to top (InitialY) and left (InitialX), negative values (including '-0') to bottom (InitialY) and right (InitialX).<br />- `initialWidth`: undefined<br />- `initialHeight`: undefined<br />- `initialX`: undefined<br />- `initialY`: undefined<br />- `initiallyDocked`: undefined<br />- `side`: undefined<br />- `minimizeable`: undefined | `{`<br />`    initialWidth: 240,`<br />`    initialHeight: 320,`<br />`    initialX: 0,`<br />`    initialY: 0,`<br />`    initiallyDocked: false,`<br />`    side: 'left',`<br />`    minimizeable: false`<br />`}` |
| highlightAllResults | `bool` | Whether to highlight all results if no result is hovered. | `true` |
| initialRadiusUnits | `string` | The initial radius units of the identify dialog in radius mode. One of 'm', 'ft', 'km', 'mi'. | `'m'` |
| longAttributesDisplay | `{"wrap", "ellipsis"}` | How to handle long attribute names / values. | `'wrap'` |
| onlyShowDialogWithResults | `bool` | Whether to only show the results dialog if there are results to display. | `undefined` |
| params | `object` | Extra params to append to the GetFeatureInfo request (i.e. `FI_POINT_TOLERANCE`, `FI_LINE_TOLERANCE`, `feature_count`, ...). Additionally, `region_feature_count` is supported. | `undefined` |
| persistResultsOnWindowClose | `bool` | Whether to persist the results when the window is closed. Only relevant if `clearResultsOnClose` is `false`. | `undefined` |
| replaceImageUrls | `bool` | Whether to replace an attribute value containing an URL to an image with an inline image. | `true` |
| resultDisplayMode | `{"tree", "flat", "paginated", "table"}` | Result display mode. | `'flat'` |
| resultGridSize | `number` | Target cell size of the result grid in comparison mode. | `200` |
| resultMultiDisplay | `bool` | Whether multi-display mode should be enabled by default, only relevant if `resultDisplayMode` is `paginated`. | `false` |
| selectionSerializeKeys | `object` | Lookup of `{"<layerUrl#layerName>": "<key>"}` of keys (i.e. the feature attribute name) used when serializing selections. If `selectionSerializeKeys` is set, only the layers listed will be exported. | `undefined` |
| showAttributeCopyButton | `bool` | Whether to show a button to copy an attribute value to the clipboard when hovering it. | `undefined` |
| showLayerSelector | `bool` | Whether to show a layer selector to filter the identify results by layer. | `true` |
| showLayerTitles | `bool` | Whether to prefix the identify result titles with the respective layer name. | `true` |
| showZoomToResults | `bool` | Show zoom to all results button. | `true` |
| skipEmptyFeatureAttributes | `bool` | Whether to skip empty feature attributes. | `undefined` |

## GeometryDigitizer<a name="geometrydigitizer"></a>

Allows digitizing geometries to send to configured applications.

Configure the available target applications in `themesConfig.json`:
```
{
  "themes": {
    "items": [{
      ...
      "pluginData": {
        "geometryLinks": ["<geomLinkName>", "<geomLinkName>", ...]
      }
    }],
  },
  "pluginData": {
    "geometryLinks": [
      {
        "name": "<geomLinkName>",                 // Link name referenced in theme item
        "title": "<geomLinkTitle>",               // Link title, displayed in the selection combo
        "geomType": ["<geomType>", "<geomType>"], // Supported geometry types (Point, LineString, Polygon)
        "format": "wkt|geojson",                  // Format of data to send to application
        "url": "<targetApplicationUrl>",          // Application target URL, receiving the POST submit. Can contain the $username$ placeholder parameter.
        "params": {"<key>": "<value>", ...}       // Optional: additional form parameters to post to URL
        "target": "<target>" | {                  // Optional: form POST target which to display the result
          "iframedialog": true,                   // Use an iframe dialog
          "w": <dialogWidth>,                     // Dialog width
          "h": <dialogHeight>                     // Dialog height
        }
      }
    ]
  }
}
```
If you are using `qwc-services`, you will need to explicitly permit the geometry links in the `qwc-admin-gui` as follows:

* Create and permit a `Plugin` resource with name `geometryLinks`
* Create and permit `Plugin data` resources with name equal to `<geomLinkName>`

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| styleActive | `{`<br />`  strokeColor: array,`<br />`  strokeWidth: number,`<br />`  strokeDash: array,`<br />`  fillColor: array,`<br />`}` | The style of active geometries (i.e. supported by the selected application)<br />- `strokeColor`: undefined<br />- `strokeWidth`: undefined<br />- `strokeDash`: undefined<br />- `fillColor`: undefined | `{`<br />`    strokeColor: [0, 160, 0, 1],`<br />`    fillColor: [0, 160, 0, 0.33]`<br />`}` |
| styleInactive | `{`<br />`  strokeColor: array,`<br />`  strokeWidth: number,`<br />`  strokeDash: array,`<br />`  fillColor: array,`<br />`}` | The style of inactive (i.e. not supported by the selected application)<br />- `strokeColor`: undefined<br />- `strokeWidth`: undefined<br />- `strokeDash`: undefined<br />- `fillColor`: undefined | `{`<br />`    strokeColor: [127, 127, 127, 1],`<br />`    fillColor: [127, 127, 127, 0.33]`<br />`}` |

## HeightProfile<a name="heightprofile"></a>

Displays a height profile along a measured line.

Triggered automatically when a line is measured via the `Measure` plugin.

Requires `elevationServiceUrl` in `config.json` to point to a `qwc-elevation-service`,
or a custom elevation interface to be exposed in `window.QWC2ElevationInterface`, see
[ElevationInterface.js](https://github.com/qgis/qwc2/blob/master/utils/ElevationInterface.js).

The print height profile functionality requires a template located by default at `assets/templates/heightprofileprint.html`
with containing a container element with `id=heightprofilecontainer`.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| height | `number` | The height of the height profile widget in pixels. | `150` |
| heightProfilePrecision | `number` | The precision of displayed and exported values (0: no decimals, 1: 1 decimal position, etc). | `0` |
| samples | `number` | The number of elevation samples to query. | `500` |
| templatePath | `string` | Template location for the height profile print functionality | `":/templates/heightprofileprint.html"` |

## Help<a name="help"></a>

Displays a custom help dialog in a sidebar.

Define the help contents by specifying the `bodyContentsFragmentUrl` prop.

Further variants can be configured through the `modes` prop, selected by the `mode` of the
app menu or toolbar entry which opens them, i.e. to display a privacy policy next to the
regular help contents:

    {"name": "Help", "cfg": {"bodyContentsFragmentUrl": "assets/help.html", "modes": {"Privacy": {"icon": "lock", "bodyContentsFragmentUrl": "assets/privacy.html"}}}}
    {"key": "Help", "mode": "Privacy", "icon": "lock"}

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| bodyContentsFragmentUrl | `string` | URL to a document containing a HTML fragment to display in the Help sidebar. | `undefined` |
| modes | `<key>: {`<br />`  bodyContentsFragmentUrl: string,`<br />`  icon: string,`<br />`  title: string,`<br />`}` | Alternative help contents, keyed by the `mode` of the app menu or toolbar entry which opens them.<br /> `icon` defaults to `info`, `title` to the `appmenu.items.Help<mode>` message. | `{}` |
| side | `string` | The side of the application on which to display the sidebar. | `'right'` |

## HomeButton<a name="homebutton"></a>

Map button for reverting to the home extent of the theme.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| position | `number` | The position slot index of the map button, from the bottom (0: bottom slot). | `5` |
| themeFlagBlacklist | `[string]` | Omit the button in themes matching one of these flags. | `undefined` |
| themeFlagWhitelist | `[string]` | Only show the button in themes matching one of these flags. | `undefined` |

## Identify<a name="identify"></a>

Displays queried feature attributes.

Uses WMS GetFeatureInfo to query features and displays the result in
table, as a HTML fragment or as plain text based on the supported GetFeatureInfo
format.

Extendable in combination with the `qwc-feature-info-service`, which provides support
for customized queries and templates for the result presentation.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| appendResultsByDefault | `bool` | Whether to append results by default (without having to press `CTRL` when clicking). | `undefined` |
| availableRegionModes | `[string]` | Available region identify modes. | `['Region', 'Radius', 'Circle', 'Rectangle']` |
| clearResultsOnClose | `bool` | Whether to clear the identify results when exiting the identify tool. | `true` |
| enableAggregatedReports | `bool` | Whether to enable the aggregated report download button. | `true` |
| enableCompare | `bool` | Whether to enable the possibility select results for comparison. | `true` |
| enableExport | `{bool, array}` | Whether to enable the export functionality. Either `true|false` or a list of single allowed formats (builtin formats: `json`, `geojson`, `csv`, `csvzip`, `shapefile`, `xlsx`). If a list is provided, the export formats will be sorted according to that list, and the default format will be the first format of the list. | `true` |
| exitTaskOnResultsClose | `bool` | Whether to clear the task when the results window is closed. | `undefined` |
| exportGeometry | `bool` | Whether to include the geometry in exported features. Default: `true`. | `true` |
| geometry | `{`<br />`  initialWidth: {number, string  },`<br />`  initialHeight: {number, string  },`<br />`  initialX: {number, string  },`<br />`  initialY: {number, string  },`<br />`  initiallyDocked: bool,`<br />`  side: string,`<br />`  minimizeable: bool,`<br />`}` | Default window geometry with size, position and docking status. Positive position values (including '0') are related to top (InitialY) and left (InitialX), negative values (including '-0') to bottom (InitialY) and right (InitialX).<br />- `initialWidth`: undefined<br />- `initialHeight`: undefined<br />- `initialX`: undefined<br />- `initialY`: undefined<br />- `initiallyDocked`: undefined<br />- `side`: undefined<br />- `minimizeable`: undefined | `{`<br />`    initialWidth: 240,`<br />`    initialHeight: 320,`<br />`    initialX: 0,`<br />`    initialY: 0,`<br />`    initiallyDocked: false,`<br />`    side: 'left',`<br />`    minimizeable: false`<br />`}` |
| highlightAllResults | `bool` | Whether to highlight all results if no result is hovered. | `true` |
| identifySearchResults | `bool` | Whether to trigger an identify when selecting a search result. | `undefined` |
| initialRadiusUnits | `string` | The initial radius units of the identify dialog in radius mode. One of 'm', 'ft', 'km', 'mi'. | `'m'` |
| longAttributesDisplay | `{"wrap", "ellipsis"}` | How to handle long attribute names / values. | `'wrap'` |
| onlyShowDialogWithResults | `bool` | Whether to only show the results dialog if there are results to display. | `undefined` |
| params | `object` | Extra params to append to the GetFeatureInfo request (i.e. `FI_POINT_TOLERANCE`, `FI_LINE_TOLERANCE`, `feature_count`, ...). Additionally, `region_feature_count` is supported. | `undefined` |
| replaceImageUrls | `bool` | Whether to replace an attribute value containing an URL to an image with an inline image. | `true` |
| resultDisplayMode | `{"tree", "flat", "paginated", "table"}` | Result display mode. | `'flat'` |
| resultGridSize | `number` | Target cell size of the result grid in comparison mode. | `200` |
| resultMultiDisplay | `bool` | Whether multi-display mode should be enabled by default, only relevant if `resultDisplayMode` is `paginated`. | `false` |
| selectionSerializeKeys | `object` | Lookup of `{"<layerUrl#layerName>": "<key>"}` of keys (i.e. the feature attribute name) used when serializing selections. If `selectionSerializeKeys` is set, only the layers listed will be exported. | `undefined` |
| showAttributeCopyButton | `bool` | Whether to show a button to copy an attribute value to the clipboard when hovering it. | `undefined` |
| showLayerSelector | `bool` | Whether to show a layer selector to filter the identify results by layer. | `true` |
| showLayerTitles | `bool` | Whether to prefix the identify result titles with the respective layer name. | `true` |
| showZoomToResults | `bool` | Show zoom to all results button. | `undefined` |
| skipEmptyFeatureAttributes | `bool` | Whether to skip empty feature attributes. | `undefined` |

## LayerCatalog<a name="layercatalog"></a>

Displays a pre-configured catalog of external layers in a window.

Configured through a catalog JSON containing a tree of external layer identifiers.

For catalog entries containing a `wms` resource, you can specify `"asGroup": <true|false|"option">`, which behaves as follows:

* `false`: imports the layer as a flat layer, without sublayer structure. This is the default behaviour for entries without sublayers if `asGroup` is not specified.
* `true`:  imports the layer as a group, with sublayer structure. If the catalog entry has sublayers, the sublayer structure will be filtered to only include these sublayers.
* `"option"`: imports the layer as a flat layer when clicking on the catalog entry, but displays an icon to optionally import the layer as a group layer. This is the default behaviour for entries with sublayers if `asGroup` is not specified.

You can set a default fallback value for `asGroup` via the  `defaultAsGroupValue` `LayerCatalog` configuration option.

You can specify custom search terms which should be matched against the catalog filter text in `searchterms`.

Example:

```json
{
  "catalog": [
    {
      "title": "Öffentlicher Verkehr swissTLMRegio",
      "resource": "wms:http://wms.geo.admin.ch#ch.swisstopo.vec200-transportation-oeffentliche-verkehr",
      "asGroup": true,
      "searchterms": ["haltestellen", "bus", "zug", "tram"]
    },
    {
      "title": "Gewässerschutz",
      "resource": "wms:https://geo.so.ch/api/wms#ch.so.afu.gewaesserschutz[50]"
    },
    {
      "title": "Landeskarten",
      "sublayers": [
        {
          "title": "Landeskarte 1:1 Million | LK1000",
          "resource": "wms:http://wms.geo.admin.ch#ch.swisstopo.pixelkarte-farbe-pk1000.noscale"
        },
        {
          "title": "Landeskarte 1:100`000 | LK100",
          "resource": "wms:http://wms.geo.admin.ch#ch.swisstopo.pixelkarte-farbe-pk100.noscale"
        }
      ]
    },
    {
      "title": "Edit Demo",
      "resource": "wms:https://demo.qwc.app/ows/qwc_demo#edit_demo",
      "sublayers": [{
        "title": "Edit Points",
        "resource": "wms:https://demo.qwc.app/ows/qwc_demo#edit_points"
      },
      {
        "title": "Edit Lines",
        "resource": "wms:https://demo.qwc.app/ows/qwc_demo#edit_lines"
      }],
      "asGroup": "option"
    }
  ]
}
```

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| catalogUrl | `string` | The URL to the catalog JSON file. | `undefined` |
| defaultAsGroupValue | `{bool, string}` | Optional default value for `asGroup`, with possible values as documented above. | `undefined` |
| geometry | `{`<br />`  initialWidth: {number, string  },`<br />`  initialHeight: {number, string  },`<br />`  initialX: {number, string  },`<br />`  initialY: {number, string  },`<br />`  initiallyDocked: bool,`<br />`  side: string,`<br />`}` | Default window geometry with size, position and docking status. Positive position values (including '0') are related to top (InitialY) and left (InitialX), negative values (including '-0') to bottom (InitialY) and right (InitialX).<br />- `initialWidth`: undefined<br />- `initialHeight`: undefined<br />- `initialX`: undefined<br />- `initialY`: undefined<br />- `initiallyDocked`: undefined<br />- `side`: undefined | `{`<br />`    initialWidth: 320,`<br />`    initialHeight: 320,`<br />`    initialX: 0,`<br />`    initialY: 0,`<br />`    initiallyDocked: false,`<br />`    side: 'left'`<br />`}` |
| levelBasedIndentSize | `bool` | Whether to increase the indent size dynamically according to the current level (`true`) or keep the indent size constant (`false`). | `true` |
| registerCatalogSearchProvider | `bool` | Whether to register a search provider which allows searching catalog layers through the global search field. | `true` |
| toggleGroupOnClick | `bool` | Whether clicking the group name toggles the WMS group rather than loading the grouped layer. | `false` |

## LayerTree<a name="layertree"></a>

Displays the map layer tree in a sidebar.

The print legend functionality requires a template located by default at assets/templates/legendprint.html
with containing a container element with id=legendcontainer.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| addImportedLayersBehind | `func` | Whether to add imported layers behind the existing tree layers. | `undefined` |
| allowCompare | `bool` | Whether to enable the compare function. Requires the `MapCompare` plugin. | `true` |
| allowImport | `bool` | Whether to allow importing external layers. | `true` |
| allowLayerTreeSeparators | `bool` | Whether to allow adding separator entries in the layer tree, useful for organizing the tree. | `undefined` |
| allowMapTips | `bool` | Whether to allow enabling map tips. | `true` |
| allowRemovingThemeLayers | `bool` | Whether to allow removing theme layers. | `undefined` |
| allowSelectIdentifyableLayers | `bool` | Whether to allow selection of identifiable layers. The `showQueryableIcon` property should be `true` to be able to select identifiable layers. | `false` |
| bboxDependentLegend | `{bool, string}` | Whether to display a BBOX dependent legend. Can be `true|false|"theme"`, latter means only for theme layers. | `false` |
| dndDelay | `number` | The DnD delay when dragging a layer tree entry, in milliseconds. | `200` |
| enableLegendPrint | `bool` | Whether to enable the legend print functionality. | `true` |
| enableServiceInfo | `bool` | Whether to display a service info button to display the WMS service metadata. | `true` |
| enableVisibleFilter | `bool` | Whether to display a button to filter invisible layers from the layertree. | `true` |
| excludeLegendLayers | `array` | List of layernames for which no legend is displayed, neither as icon nor in the legend print. | `[]` |
| extraLegendParameters | `string` | Additional parameters to pass to the GetLegendGraphics request. | `undefined` |
| fallbackDrag | `bool` | Whether to use the fallback logic for drag-and-drop. | `undefined` |
| flattenGroups | `bool` | Whether to display a flat layer tree, omitting any groups. | `false` |
| grayUnchecked | `bool` | Whether to display unchecked layers gray in the layertree. | `true` |
| groupTogglesSublayers | `bool` | Whether toggling a group also toggles all sublayers. | `false` |
| infoInSettings | `bool` | Whether to display the layer info button inside the layer settings menu rather than next to the layer title. | `true` |
| layerInfoGeometry | `{`<br />`  initialWidth: {number, string  },`<br />`  initialHeight: {number, string  },`<br />`  initialX: {number, string  },`<br />`  initialY: {number, string  },`<br />`  initiallyDocked: bool,`<br />`}` | Default layer info window geometry with size, position and docking status.<br />- `initialWidth`: undefined<br />- `initialHeight`: undefined<br />- `initialX`: undefined<br />- `initialY`: undefined<br />- `initiallyDocked`: undefined | `{`<br />`    initialWidth: 480,`<br />`    initialHeight: 480,`<br />`    initialX: null,`<br />`    initialY: null,`<br />`    initiallyDocked: false`<br />`}` |
| onlyGroups | `bool` | Whether to only display layer groups but not individual layers in layertree. | `false` |
| scaleDependentLegend | `{bool, string}` | Whether to display a scale dependent legend. Can be `true|false|"theme"`, latter means only for theme layers. | `undefined` |
| showAttributeTableLink | `bool` | Whether to display an icon linking to the layer attribute table in the layer options menu. | `undefined` |
| showGroupStyleSelector | `bool` | Whether to show style selection menu for groups (if `showStyleSelector` is `true`). | `true` |
| showLegendIcons | `bool` | Whether to display legend icons. | `true` |
| showQueryableIcon | `bool` | Whether to display the queryable icon to indicate that a layer is identifyable. | `true` |
| showRootEntry | `bool` | Whether to display the root entry of the layertree. | `true` |
| showStyleSelector | `bool` | Whether to show the style selection menu for layers with multiple styles. | `true` |
| showTitlebarSettingsMenu | `bool` | Whether to show a settings menu in the titlebar which groups all titlebar buttons. | `undefined` |
| showToggleAllLayersCheckbox | `bool` | Whether to display a checkbox to toggle all layers. | `true` |
| side | `string` | The side of the application on which to display the sidebar. | `'right'` |
| templatePath | `string` | Template location for the legend print functionality | `":/templates/legendprint.html"` |
| width | `string` | The initial width of the layertree, as a CSS width string. | `"25em"` |

## LocateButton<a name="locatebutton"></a>

Map button for controlling the locate (GPS) state.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| position | `number` | The position slot index of the map button, from the bottom (0: bottom slot). | `2` |
| themeFlagBlacklist | `[string]` | Omit the button in themes matching one of these flags. | `undefined` |
| themeFlagWhitelist | `[string]` | Only show the button in themes matching one of these flags. | `undefined` |

## Map<a name="map"></a>

The main map component.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| mapOptions | `{`<br />`  constrainExtent: bool,`<br />`  constrainOnlyCenter: bool,`<br />`  enableRotation: bool,`<br />`  freezeUpdatesOnPan: bool,`<br />`  kineticPanParams: {`<br />`    decay: number,`<br />`    delay: number,`<br />`    minVelocity: number,`<br />`  },`<br />`  panPageSize: number,`<br />`  panStepSize: number,`<br />`  rotation: number,`<br />`  zoomDuration: number,`<br />`}` | Map options.<br />- `constrainExtent`: Whether to constrain the map extent to the theme extent.<br />- `constrainOnlyCenter`: Whether to constrain only the map center to the theme extent.<br />- `enableRotation`: Whether to allow rotating the map.<br />- `freezeUpdatesOnPan`: Whether to freeze map updates on pan<br />- `kineticPanParams`: Kinetic pan parameters, see https://openlayers.org/en/latest/apidoc/module-ol_Kinetic-Kinetic.html. If unset, kinetic panning is disabled.<br />- `panPageSize`: Pan step when pressing PageUp/Down keys, as a fraction of the map width/height.<br />- `panStepSize`: Pan step when pressing the arrow keys, as a fraction of the map width/height.<br />- `rotation`: Initial map rotation, in degrees.<br />- `zoomDuration`: Duration of the zoom animation, in ms. | `{`<br />`    constrainExtent: false,`<br />`    constrainOnlyCenter: false,`<br />`    enableRotation: true,`<br />`    freezeUpdatesOnPan: true,`<br />`    kineticPanParams: null,`<br />`    panPageSize: 1,`<br />`    panStepSize: 0.25,`<br />`    rotation: 0,`<br />`    zoomDuration: 250`<br />`}` |
| showLoading | `bool` | Whether to display the loading spinner when layers are loading. | `true` |
| swipeGeometryTypeBlacklist | `[string]` | A list of layer geometry types to ignore when determining the top-most layer to compare. | `[]` |
| swipeLayerNameBlacklist | `[string]` | A list of layer names to ignore when determining the top-most layer to compare. You can use `*` as a wildcard character. | `[]` |
| toolsOptions | `object` | Options to pass to the map support plugins, in the form `{"<Name>": {<options>}}`.<br />Refer to the documentation of the <a href="#mapSupportPlugins">Map support plugins</a> for settable options. | `{}` |
| viewSwitcherPosition | `number` | Position of the view switcher button. | `6` |

## MapCompare<a name="mapcompare"></a>

Allows comparing the top layer with the rest of the map.

Activated through a checkbox in the LayerTree.

## MapCopyright<a name="mapcopyright"></a>

Displays layer attributions in the bottom right corner of the map.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| prefixCopyrightsWithLayerNames | `bool` | Whether to prepend the layer name to the attribution string. | `undefined` |
| showThemeCopyrightOnly | `bool` | Whether to only display the attribution of the theme, omitting external layers. | `undefined` |

## MapDropImport<a name="mapdropimport"></a>

Adds layers by dropping supported files (KML, KMZ, GeoJSON, zipped Shapefile, GeoPDF, DXF) onto the map.

Dropped DXF files are interpreted in the map CRS, use the ImportLayer panel to pick a different one.

Disabled if `disableImportingLocalLayers` is set in the theme or global config.

## MapExport<a name="mapexport"></a>

Allows exporting a selected portion of the map to a variety of formats.

Unless a fixed `pageSizes` entry is selected, the export extent is drawn freely on the map and
the corner handles resize it in both directions independently. Hold `Shift` while dragging a
corner to preserve the aspect ratio of the selection.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| allowedFormats | `[string]` | Whitelist of allowed export format mimetypes. If empty, supported formats are listed. Formats are sorted according to this list, and the first entry becomes the default format. Supported mimetypes are: `image/jpeg`, `image/png`, `image/png; mode=16bit`, `image/png; mode=8bit`, `image/png; mode=1bit`, `image/geotiff`, `image/tiff`, `application/dxf`, `application/pdf`. | `undefined` |
| allowedScales | `{[number], bool}` | List of scales at which to export the map. If empty, scale can be freely specified. If `false`, the map can only be exported at the current scale. | `undefined` |
| defaultFormat | `string` | Default export format mimetype. If empty, first available format is used. | `undefined` |
| defaultScaleFactor | `number` | The factor to apply to the map scale to determine the initial export map scale (if `allowedScales` is not `false`). | `1` |
| dpis | `[number]` | List of dpis at which to export the map. If empty, the default server dpi is used. | `undefined` |
| exportExternalLayers | `bool` | Whether to include external layers in the image. Requires QGIS Server 3.x! | `true` |
| fileNameTemplate | `string` | Template for the name of the generated files when downloading. Can contain the placeholders `{username}`, `{tenant}`, `{theme}`, `{themeTitle}`, `{timestamp}`. | `'{theme}_{timestamp}'` |
| forceAvailableFormats | `array` | Formats to force as available even if the map capabilities report otherwise. Useful if a serviceUrl is defined in a format configuration. | `undefined` |
| formatConfiguration | `<key>: [{`<br />`  name: string,`<br />`  labelMsgId: string,`<br />`  extraQuery: string,`<br />`  formatOptions: string,`<br />`  baseLayer: string,`<br />`  projections: array,`<br />`  serviceUrl: string,`<br />`}]` | Custom format export configuration. Specify a format mime-type (i.e. `application/dxf`) as key, and an array of one or more configurations as value.<br /> If more than one configuration per format is provided, a selection combo will be displayed.<br /> `labelMsgId` is a translation string message id for the combo label. If not defined, `name` will be displayed.<br /> `extraQuery` will be appended to the query string (replacing any existing parameters).<br /> `formatOptions` will be passed as FORMAT_OPTIONS.<br /> `baseLayer` will be appended to the LAYERS instead of the background layer.<br /> `projections` is a list of export projections. If empty, the map projection is automatically used.<br /> `serviceUrl` is the address of a custom service to use instead of the layer OWS service url. | `undefined` |
| pageSizes | `[{`<br />`  name: string,`<br />`  width: number,`<br />`  height: number,`<br />`}]` | List of image sizes to offer, in addition to the free-hand selection. The width and height are in millimeters. | `[]` |
| side | `string` | The side of the application on which to display the sidebar. | `'right'` |

## MapFilter<a name="mapfilter"></a>

Allows filtering the map content via QGIS Server WMS FILTER.

See [Map filtering](../../topics/MapFilter).

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| allowCustomFilters | `bool` | Whether to allow custom filters. | `undefined` |
| allowFilterByGeom | `bool` | Whether to allow filter by geometry. Requires the filter_geom plugin from qwc-qgis-server-plugins, and the filter will only be applied to postgis layers. | `undefined` |
| allowFilterByTime | `bool` | Whether to display the temporal filter if temporal dimensions are found. | `true` |
| highlightStyle | `{`<br />`  strokeColor: array,`<br />`  strokeWidth: number,`<br />`  strokeDash: array,`<br />`  fillColor: array,`<br />`}` | The style used for highlighting filter geometries.<br />- `strokeColor`: undefined<br />- `strokeWidth`: undefined<br />- `strokeDash`: undefined<br />- `fillColor`: undefined | `undefined` |
| position | `number` | The position slot index of the map button, from the bottom (0: bottom slot). Set to -1 to hide the button. | `5` |
| side | `string` | The side of the application on which to display the sidebar. | `undefined` |

## MapInfoTooltip<a name="mapinfotooltip"></a>

Provides map context information when right-clicking on the map.

Displays the coordinates at the picked position by default.

If `elevationServiceUrl` in `config.json` to points to a `qwc-elevation-service`,
or a custom elevation interface is exposed in `window.QWC2ElevationInterface` (see
[ElevationInterface.js](https://github.com/qgis/qwc2/blob/master/utils/ElevationInterface.js)), the
height at the picked position is also displayed.

If `mapInfoServiceUrl` in `config.json` points to a `qwc-mapinfo-service`, additional
custom information according to the `qwc-mapinfo-service` configuration is returned.

You can pass additional plugin components to the `MapInfoTooltip` in `appConfig.js`:
```json
MapInfoTooltipPlugin: MapInfoTooltipPlugin([FirstPlugin, SecondPlugin])
```
where a Plugin is a React component of the form
```jsx
class MapInfoTooltipPlugin extends React.Component {
  static propTypes = {
    point: PropTypes.object,
    closePopup: PropTypes.func
  }
  render() { return ...; }
};
```

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| elevationPrecision | `number` | The number of decimal places to display for elevation values. | `0` |
| includeDisplayCrs | `bool` | Whether to display coordinates in the display CRS. | `true` |
| includeMapCrs | `bool` | Whether to display coordinates in map CRS. | `true` |
| includeWGS84 | `bool` | Whether to display coordinates in WGS84. | `true` |
| plugins | `array` | Additional plugin components for the map info tooltip. | `[]` |

## MapLegend<a name="maplegend"></a>

Displays the map legend in a floating dialog.

The user can toggle whether to display only layers which are enabled, visible in the current extent and/or visible at the current scale.

See https://docs.qgis.org/3.28/en/docs/server_manual/services/wms.html#wms-getlegendgraphic for supported extra legend params.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| addGroupTitles | `bool` | Whether to add group titles to the legend. | `false` |
| addLayerTitles | `bool` | Whether to add layer titles to the legend. Note that often the legend image itself already contains the layer title. | `false` |
| bboxDependentLegend | `bool` | Whether to display a BBOX-dependent legend by default. | `false` |
| excludeLayers | `array` | List of layernames to exclude from the legend. | `[]` |
| extraLegendParameters | `string` | Extra parameters to add to the GetLegendGraphics request. | `undefined` |
| geometry | `{`<br />`  initialWidth: {number, string  },`<br />`  initialHeight: {number, string  },`<br />`  initialX: {number, string  },`<br />`  initialY: {number, string  },`<br />`  initiallyDocked: bool,`<br />`  side: string,`<br />`}` | Default window geometry with size, position and docking status. A locked window is not closeable and not resizeable. Positive position values (including '0') are related to top (InitialY) and left (InitialX), negative values (including '-0') to bottom (InitialY) and right (InitialX).<br />- `initialWidth`: undefined<br />- `initialHeight`: undefined<br />- `initialX`: undefined<br />- `initialY`: undefined<br />- `initiallyDocked`: undefined<br />- `side`: undefined | `{`<br />`    initialWidth: 320,`<br />`    initialHeight: 320,`<br />`    initialX: 0,`<br />`    initialY: 0,`<br />`    initiallyDocked: false,`<br />`    side: 'left'`<br />`}` |
| lockedWindow | `bool` | Whether the legend window is locked (always visible, not moveable or closeable). Set position and size via `geometry`. | `undefined` |
| onlyVisibleLegend | `bool` | Whether to only include enabled layers in the legend by default. | `false` |
| scaleDependentLegend | `bool` | Whether to display a scale-dependent legend by default. | `false` |
| showOnStartup | `bool` | Whether to show the MapLegend on startup. Useful if `startupTask` is already set to another task. | `undefined` |

## MapTip<a name="maptip"></a>

Displays maptips by hovering over features on the map.

Queries the map tips configured in the QGIS layer properties over GetFeatureInfo.

The map tip needs to be configured in QGIS Layer Properties &rarr; Display.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| layerFeatureCount | `number` | The maximum number of feature maptips to display for a single layer. | `5` |
| maxHeight | `string` | The maximum height of the maptip popop bubble, as a CSS string. | `"15em"` |
| maxWidth | `string` | The maximum height of the maptip popop bubble, as a CSS string. | `"20em"` |
| showFeatureSelection | `bool` | Whether to show the maptip feature selection on the map or not | `true` |

## Measure<a name="measure"></a>

Allows measuring points/lines/areas on the map.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| bearingHeadMarker | `string` | Head marker of bearing line measurement geometry. Can be one of `OUTARROW`, `INARROW`, `LINE`. | `undefined` |
| bearingTailMarker | `string` | Tail marker of bearing line measurement geometry. Can be one of `OUTARROW`, `INARROW`, `LINE`. | `undefined` |
| clearMeasurementsOnExit | `bool` | Whether to clear measurements when exiting measurement tool. | `true` |
| clearMeasurementsOnModeChange | `bool` | Whether to clear measurements when changing measurement mode. | `true` |
| lineHeadMarker | `string` | Head marker of distance line measurement geometry. Can be one of `OUTARROW`, `INARROW`, `LINE`. | `undefined` |
| lineTailMarker | `string` | Tail marker of distance line measurement geometry. Can be one of `OUTARROW`, `INARROW`, `LINE`. | `undefined` |
| markerScale | `number` | Scale factor for all heade/tail markers. | `1` |
| showMeasureModeSwitcher | `bool` | Whether to show the widget to switch between measure modes. | `true` |
| showPerimeterLength | `bool` | Whether to show the perimeter length of area measurements by default. | `undefined` |
| showSegmentLengths | `bool` | Whether to show the segment lengths of line measurements by default. | `true` |
| snapping | `bool` | Whether snapping is available when editing. | `true` |
| snappingActive | `{bool, string, array}` | Whether snapping is enabled by default when editing.<br /> Either `edge`, `vertex`, `intersection`, `perpendicular`, a combination of these as an array, or `false` or `true` (i.e. all snapping modes disabled or enabled). | `true` |

## NewsPopup<a name="newspopup"></a>

Displays a newsletter in a popup dialog.

The popup won't be dispayed anymore, if the user chooses so, until a newer
revision is published (specified via newsRev prop).

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| embedIframe | `bool` | Whether to embed the news document in an iframe instead of a div. | `true` |
| newsDocument | `string` | URL to the news HTML document to display in the popup. Can contain `{lang}` as a placeholder which will be replaced with the current viewer language. | `undefined` |
| newsDocumentBody | `string` | The news document HTML body, as alternative to specifying `newsDocument`. | `undefined` |
| newsRev | `string` | Revision of the document. | `undefined` |
| showInSidebar | `bool` | Whether to show the news in a sidebar instead of a popup. | `undefined` |
| side | `string` | The side of the application on which to display the sidebar. | `undefined` |
| sidebarWidth | `string` | The default width of the sidebar, as a CSS width string. | `undefined` |

## ObjectList<a name="objectlist"></a>

Display layer object lists in a dialog.

The object list is similar to the attribute table, but displays only the display field for each object and contains no edit functionality.

To make a layer available in the object list, create a a data resource and matching permissions for it in the `qwc-admin-gui`.

This plugin queries the dataset via the editing service specified by
`editServiceUrl` in `config.json` (by default the `qwc-data-service`).

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| limitToExtent | `bool` | Whether to limit to the extent by default. | `false` |
| showColumnFilters | `bool` | Whether to show column filter fields. | `true` |
| showLimitToExtent | `bool` | Whether to show the "Limit to extent" checkbox | `true` |
| zoomLevel | `number` | The zoom level for zooming to point features. | `1000` |

## ObliqueView<a name="obliqueview"></a>

Display oblique satellite imagery.

See [Oblique View](../../topics/ObliqueView).

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| geometry | `{`<br />`  initialWidth: {number, string  },`<br />`  initialHeight: {number, string  },`<br />`  initialX: {number, string  },`<br />`  initialY: {number, string  },`<br />`  initiallyDocked: bool,`<br />`  side: string,`<br />`}` | Default window geometry with size, position and docking status. Positive position values (including '0') are related to top (InitialY) and left (InitialX), negative values (including '-0') to bottom (InitialY) and right (InitialX).<br />- `initialWidth`: undefined<br />- `initialHeight`: undefined<br />- `initialX`: undefined<br />- `initialY`: undefined<br />- `initiallyDocked`: undefined<br />- `side`: undefined | `{`<br />`    initialWidth: 480,`<br />`    initialHeight: 640,`<br />`    initialX: 0,`<br />`    initialY: 0,`<br />`    initiallyDocked: true,`<br />`    side: 'left'`<br />`}` |
| initialScale | `number` | The initial map scale. | `1000` |
| minOverviewScaleDenom | `number` | Minimal scale denominator for the overview map. | `10000` |
| scales | `[number]` | A list of allowed map scales, in decreasing order. | `[20000, 10000, 5000, 2500, 1000, 500, 250]` |

## OverviewMap<a name="overviewmap"></a>

Overview map support for the map component.

Additionally to the standard OpenLayers OverviewMap behaviour, you can shift+select a target map extent in the OverviewMap.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| fixedView | `{`<br />`  center: array,`<br />`  scale: number,`<br />`}` | A fixed center / scale (denominator) for the overview map.<br />- `center`: The center of the fixed overview map.<br />- `scale`: The scale of the fixed overview map. | `undefined` |
| height | `number` | The height of the overview map, in pixels. | `200` |
| options | `object` | See [OpenLayers API doc](https://openlayers.org/en/latest/apidoc/module-ol_control_OverviewMap-OverviewMap.html) for general options.<br /> Additionally, you can specify:<br /> - `layer`: Custom overview layer, in the same form as background layer definitions (`{type: "<wms|wmts>", "url": ...}`).<br /> - `viewOptions`: Options for the OverviewMap View, see [OpenLayers API doc](https://openlayers.org/en/latest/apidoc/module-ol_View.html). | `{}` |
| width | `number` | The width of the overview map, in pixels. | `200` |

## Panoramax<a name="panoramax"></a>

Panoramax Integration for QWC2.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| loadSequencesTiles | `bool` | Whether or not to load the layer containing the image sequences. | `true` |
| panoramaxInstance | `string` | URL of the Panoramax instance. | `'api.panoramax.xyz'` |
| tileMode | `string` | Mode for the image sequences layer: either WMS (Require a custom URL) or MVT(EPSG:3857 only). | `'mvt'` |
| wmsUrl | `string` | URL of the WMS image sequences layer. | `undefined` |

## Portal<a name="portal"></a>

Displays a landing lage, consisting of a full-screen theme switcher and a configurable menu.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| bottomBarLinks | `[{`<br />`  href: string,`<br />`  label: string,`<br />`  labelmsgid: string,`<br />`  target: string,`<br />`}]` | Links to show in the portal bottom bar | `undefined` |
| collapsibleGroups | `bool` | Whether to allow collapsing groups in the theme switcher. | `undefined` |
| expandGroups | `bool` | Whether to expand theme groups by default. | `undefined` |
| keepMenuOpen | `bool` | Whether to keep menu open. | `undefined` |
| logo | `string` | Name of a logo image below assets/img. | `undefined` |
| menuItems | `array` | Portal menu items, in the same format as the TopBar menu items. | `[]` |
| showCloseButton | `bool` | Whether to show a button to close the portal without selecting a theme. | `true` |
| showMenuOnStartup | `bool` | Whether the menu should be visible on startup. | `undefined` |
| topBarText | `string` | Portal title text to show in the top bar. | `undefined` |

## Print<a name="print"></a>

Invokes QGIS Server WMS GetPrint to print the map to PDF.

Uses the print layouts defined in the QGIS project.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| allowGeoPdfExport | `bool` | Whether to allow GeoPDF export. Requires QGIS Server 3.32 or newer. | `undefined` |
| defaultDpi | `number` | The default print dpi. | `300` |
| defaultScaleFactor | `number` | The factor to apply to the map scale to determine the initial print map scale. | `0.5` |
| displayPrintSeries | `bool` | Show an option to print a series of extents. | `false` |
| displayRotation | `bool` | Whether to display the printing rotation control. | `true` |
| fileNameTemplate | `string` | Template for the name of the generated files when downloading. Can contain the placeholders `{layout}`, `{username}`, `{tenant}`, `{theme}`, `{themeTitle}`, `{timestamp}`. | `'{theme}_{timestamp}'` |
| formats | `[string]` | Export layout format mimetypes. If format is not supported by QGIS Server, print will fail. | `['application/pdf', 'image/jpeg', 'image/png', 'image/svg']` |
| gridInitiallyEnabled | `bool` | Whether the grid is enabled by default. | `false` |
| hideAutopopulatedFields | `bool` | Whether to hide form fields which contain autopopulated values (i.e. search result label). | `undefined` |
| inlinePrintOutput | `bool` | Whether to display the print output in an inline dialog instead triggering a download. | `false` |
| layoutHidePrefix | `{string, [string]}` | Hide layouts which begin with this prefix, or with any of the prefixes in the specified list. | `undefined` |
| layoutSortOrder | `string` | Layout sort order, asc or desc. | `'asc'` |
| movePrintSeries | `bool` | Whether to allow moving the extent while selecting the print series. | `false` |
| omitLayoutPathsFromTitle | `bool` | Whether to cut off any layout path prefixes (i.e. as in `subdir/Layout Name`) from the layout titles displayed in selection combo. | `undefined` |
| printExternalLayers | `bool` | Whether to print external layers. Requires QGIS Server 3.x! | `true` |
| printMapHighlights | `bool` | Whether to print highlights on the map, e.g. selected features or redlining. | `true` |
| restrictToPrintScales | `bool` | Restrict print scale to list of predefined print scales, if any. | `undefined` |
| side | `string` | The side of the application on which to display the sidebar. | `'right'` |

## Redlining<a name="redlining"></a>

Allows drawing figures and text labels on the map.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| allowGeometryLabels | `bool` | Whether to allow labeling geometric figures. | `true` |
| defaultAreaUnit | `string` | Default area unit. Options: `metric`, `imperial`, `sqm`, `ha`, `sqkm`, `sqft`, `acre`, `sqmi` | `'metric'` |
| defaultBorderColor | `array` | Default border color. In format `[r, g, b, a]`. | `[255, 0, 0, 1]` |
| defaultFillColor | `array` | Default fill color. In format `[r, g, b, a]`. | `[255, 255, 255, 1]` |
| defaultLengthUnit | `string` | Default length unit. Options: `metric`, `imperial`, `m`, `km`, `ft`, `mi` | `'metric'` |
| defaultShowMeasurements | `bool` | Whether to show measurements on redlining drawings by default. | `false` |
| defaultTextFillColor | `array` | Default text fill color. In format `[r, g, b, a]`. | `[0, 0, 0, 1]` |
| defaultTextOutlineColor | `array` | Default text outline color. In format `[r, g, b, a]`. | `[255, 255, 255, 1]` |
| hiddenTools | `array` | Tools to hide. Available tools: `PointSquare`, `PointStar`, `PointTriangle`, `Circle`, `Ellipse`, `Square`, `Box`, `HandDrawing`, `Transform`, `NumericInput`, `Buffer`, `FeatureLabel`, `Export`. | `[]` |
| predefinedBorderColors | `[array]` | Predefined border colors. In format `[[r, g, b, a], ...]`. | `undefined` |
| predefinedDashPatterns | `[array]` | Predefined dash patterns. In format `[<dash-array>, ...]`, where a dash-array is list of alternating dash and gap widths, i.e. `[8 4]` for long dashes followed by shorter gaps. | `[[], [4], [8, 8], [1, 8], [8, 8, 1, 8]]` |
| predefinedFillColors | `[array]` | Predefined fill colors. In format `[[r, g, b, a], ...]`. | `undefined` |
| snapping | `bool` | Whether snapping is available when editing. | `true` |
| snappingActive | `{bool, string, array}` | Whether snapping is enabled by default when editing.<br /> Either `edge`, `vertex`, `intersection`, `perpendicular`, a combination of these as an array, or `false` or `true` (i.e. all snapping modes disabled or enabled). | `true` |

## Reports<a name="reports"></a>

Allow generating reports for selected features.

This plugin displays all available reports for the current theme,
allows selecting one or more or all features of the layer, and finally generating
an aggregated report for all selected features.

Requires `documentServiceUrl` in `config.json` to point to a `qwc-document-service`.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| side | `string` | The side of the application on which to display the sidebar. | `undefined` |

## Routing<a name="routing"></a>

Compute routes and isochrones.

Requires `routingServiceUrl` in `config.json` pointing to a Valhalla routing service.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| enabledModes | `[string]` | List of enabled routing modes. | `["auto", "heavyvehicle", "transit", "bicycle", "pedestrian"]` |
| enabledProviders | `[string]` | List of search providers to use for routing location search. | `["coordinates", "nominatim"]` |
| geometry | `{`<br />`  initialWidth: {number, string  },`<br />`  initialHeight: {number, string  },`<br />`  initialX: {number, string  },`<br />`  initialY: {number, string  },`<br />`  initiallyDocked: bool,`<br />`  side: string,`<br />`}` | Default window geometry with size, position and docking status. Positive position values (including '0') are related to top (InitialY) and left (InitialX), negative values (including '-0') to bottom (InitialY) and right (InitialX).<br />- `initialWidth`: undefined<br />- `initialHeight`: undefined<br />- `initialX`: undefined<br />- `initialY`: undefined<br />- `initiallyDocked`: undefined<br />- `side`: undefined | `{`<br />`    initialWidth: 480,`<br />`    initialHeight: 640,`<br />`    initialX: 0,`<br />`    initialY: 0,`<br />`    initiallyDocked: true,`<br />`    side: 'left'`<br />`}` |
| showPinLabels | `bool` | Whether to label the routing waypoint pins with the route point number. | `true` |
| units | `object` | Set of units for isochrone time/distance intervals to use. | `{`<br />`    time: {`<br />`        min: 1,`<br />`        s: 60`<br />`    },`<br />`    distance: {`<br />`        km: 1,`<br />`        m: 1000`<br />`    }`<br />`}` |
| zoomAuto | `bool` | Automatically zoom to the extent of the route | `true` |

## ScratchDrawing<a name="scratchdrawing"></a>

Task which which can be invoked by other tools to draw a geometry and pass it to a callback.

Only useful for third-party code, i.e. over the JavaScript API.

Invoke as `setCurrentTask("ScratchDrawing", null, null, {callback: <function(features, crs)>});`

## SensorThingsTool<a name="sensorthingstool"></a>

Query and display sensor data from SensorThings APIs.

Allows picking Locations in the map and displaying their Datastreams as a chart.

**`config.json` sample configuration:**

Add tool to `TopBar` `menuItems` and/or `toolbarItems`:
```
{"key": "SensorThingsTool", "icon": "report"}
```

Sample plugin configuration for Fraunhofer SensorThings API with air quality data:
```
{
  "name": "SensorThingsTool",
  "cfg": {
    "sensorThingsApiUrls": [
      {
        "url": "https://airquality-frost.k8s.ilt-dmz.iosb.fraunhofer.de/v1.1"
      }
    ],
    "timeFormats": {
      "tooltip": "DD.MM.YYYY HH:mm:ss",
      "millisecond": "HH:mm:ss.SSS",
      "second": "HH:mm:ss",
      "minute": "HH:mm",
      "hour": "DD.MM.YY HH:mm",
      "day": "DD.MM.YY",
      "week": "ll",
      "month": "MM.YYYY",
      "quarter": "[Q]Q - YYYY",
      "year": "YYYY"
    }
  }
}
```

Additional theme specific `sensorThingsApiUrls` may be added to the `themesConfig.json` as follows:
```
{
  "themes": {
    "items": [
      {
        ...
        "pluginData": {
          "sensorThingsTool": ["<configName>"]
        }
      }
    ],
    "pluginData": {
      "sensorThingsTool": [
        {
          "name": "<configName>",
          "sensorThingsApiUrls": [
            {
              "url": "<SensorThings API base URL>",
              "locationsFilter": "<optional Locations filter>"
            }
          ]
        }
      ]
    }
  }
}
```
If you are using `qwc-services`, you will need to explicitly permit the `sensorThingsTool` plugin configs in the `qwc-admin-gui` as follows:
* Create and permit a `Plugin` resource with the name `sensorThingsTool`
* Create and permit `Plugin data` resources with names of corresponding `<configName>`s

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| autoAddFirstDatastream | `bool` | Automatically add the first Datastream when selecting a Location in the map. | `false` |
| autoAdjustPeriod | `{`<br />`  intervalBefore: number,`<br />`}` | Automatically adjust the visible period when adding a Datastream. Set `null` to disable.<br />Sets the period begin to `intervalBefore` before the earliest last Observation of all visible Datastreams.<br />Sets the period end to now.<br />- `intervalBefore`: Interval in seconds. | `{}` |
| clearAllOnClose | `bool` | Remove all Locations and Datastreams when closing the main window. | `false` |
| queryTolerance | `number` | Map picking tolerance in pixels | `16` |
| sensorThingsApiUrls | `[{`<br />`  url: string,`<br />`  locationsFilter: string,`<br />`}]` | List of configurations for SensorThings API URLs.<br />These are active for all themes. Theme specific URLs may be added in the `themesConfig.json`.<br />The optional `locationsFilter` is applied to Locations queries. | `[]` |
| timeFormats | `object` | Formatting patterns for displaying time values | `{`<br />`    tooltip: 'YYYY-MM-DD HH:mm:ss',`<br />`    millisecond: 'HH:mm:ss.SSS',`<br />`    second: 'HH:mm:ss',`<br />`    minute: 'HH:mm',`<br />`    hour: 'HH:mm',`<br />`    day: 'MM-DD',`<br />`    week: 'YYYY-MM-DD',`<br />`    month: 'YYYY-MM',`<br />`    quarter: '[Q]Q - YYYY',`<br />`    year: 'YYYY'`<br />`}` |
| windowSize | `object` | Default size of the SensorThings Query window | `{width: 800, height: 600}` |
| zoomFactor | `number` | Zoom factor for chart zoom buttons | `1.5` |

## ServiceInfo<a name="serviceinfo"></a>

Displays Service info window with theme informations.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| geometry | `{`<br />`  initialWidth: {number, string  },`<br />`  initialHeight: {number, string  },`<br />`  initialX: {number, string  },`<br />`  initialY: {number, string  },`<br />`  initiallyDocked: bool,`<br />`  side: string,`<br />`}` | Default window geometry with size, position and docking status. A locked window is not closeable and not resizeable. Positive position values (including '0') are related to top (InitialY) and left (InitialX), negative values (including '-0') to bottom (InitialY) and right (InitialX).<br />- `initialWidth`: undefined<br />- `initialHeight`: undefined<br />- `initialX`: undefined<br />- `initialY`: undefined<br />- `initiallyDocked`: undefined<br />- `side`: undefined | `{`<br />`    initialWidth: 480,`<br />`    initialHeight: 480,`<br />`    initialX: null,`<br />`    initialY: null,`<br />`    initiallyDocked: false`<br />`}` |
| showLayerTree | `bool` | Whether to show LayerTree alongside the plugin. Default: `false`. | `undefined` |

## Settings<a name="settings"></a>

Settings panel.

Allows configuring language and color scheme.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| colorSchemes | `[{`<br />`  title: string,`<br />`  titleMsgId: string,`<br />`  value: string,`<br />`}]` | List of available color schemes. Value is the css class name, title/titleMsgId the display name. | `[]` |
| languages | `[{`<br />`  title: string,`<br />`  titleMsgId: string,`<br />`  value: string,`<br />`}]` | List of available languages. Value is the lang code, title/titleMsgId the display name. Falls back to the toplevel `availableLocales` `config.json` setting if not set. | `null` |
| showDefaultThemeSelector | `bool` | Whether to show a selector to set the default theme/bookmark (of a logged in user). | `true` |
| side | `string` | The side of the application on which to display the sidebar. | `'right'` |

## Share<a name="share"></a>

Share the current map as a URL/permalink.

Compact permalinks will be generated if `permalinkServiceUrl` in `config.json` points to a `qwc-permalink-service`.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| restrictableGroups | `array` | List of groups for which a permalink may optionally be restricted (only displayed for a logged-in user). | `undefined` |
| showLink | `bool` | Show the map URL. | `true` |
| showQRCode | `bool` | Show the QR code of the map URL. | `true` |
| showSocials | `{bool, [string]}` | Show the social buttons. Either `true` or `false`to enable/disable all, or an array of specific buttons to display (possible choices: `email`, `facebook`, `twitter`, `linkedin`, `whatsapp`). | `true` |
| side | `string` | The side of the application on which to display the sidebar. | `'right'` |

## StartupMarker<a name="startupmarker"></a>

Displays a marker when starting up the viewer.

The marked is displayed in the center of the map if `c=<x>,<y>&hc=1` is set in the URL.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| removeMode | `string` | When to remove the marker. Possible choices: onpan, onzoom, onclickonmarker. | `'onpan'` |

## TaskButton<a name="taskbutton"></a>

Generic map button to launch a task.

The `task` generally corresponds to the `key` of a menuItem or toolbaritem.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| icon | `string` | The icon name. | `undefined` |
| mode | `string` | The task mode. | `undefined` |
| position | `number` | The position slot index of the map button, from the bottom (0: bottom slot). | `1` |
| task | `string` | The task name. | `undefined` |
| themeFlagBlacklist | `[string]` | Omit the button in themes matching one of these flags. | `undefined` |
| themeFlagWhitelist | `[string]` | Only show the button in themes matching one of these flags. | `undefined` |

## ThemeBrowser<a name="themebrowser"></a>

Theme browser panel.

An alternative to the ThemeSwitcher and LayerTree, allows navigating themes
and controlling layers in a single interface.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| allowRemovingThemeLayers | `bool` | Whether to allow removing theme layers. | `undefined` |
| bboxDependentLegend | `{bool, string}` | Whether to display a BBOX dependent legend. Can be `true|false|"theme"`, latter means only for theme layers. | `undefined` |
| fallbackDrag | `bool` | Whether to use the fallback logic for drag-and-drop. | `undefined` |
| fillIfWiderThanPerc | `number` | Make panel fill screen width if wider than the specified screen width percentage. | `undefined` |
| maxWidth | `string` | Maximum width of panel (ignored `fillIfWiderThanPerc` is set). | `undefined` |
| scaleDependentLegend | `{bool, string}` | Whether to display a scale dependent legend. Can be `true|false|"theme"`, latter means only for theme layers. | `undefined` |
| side | `string` | The side of the application on which to display the sidebar. | `'right'` |

## ThemeSwitcher<a name="themeswitcher"></a>

Theme switcher panel.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| collapsibleGroups | `bool` | Whether to allow collapsing theme groups. | `undefined` |
| expandGroups | `bool` | Whether to expand theme groups by default. | `undefined` |
| hideAddThemeButton | `bool` | Whether to hide the add theme button. Note: the button will also be hidden if the global option `allowAddingOtherThemes` is `false`. Themes flagged `addOnly` always show it. | `undefined` |
| hideAddThemeLayersButton | `bool` | Whether to hide the add theme layers button. Note: the button will also be hidden if the global option `allowAddingOtherThemes` is `false`. | `undefined` |
| showActiveTheme | `bool` | Whether to display the currently active theme below the application menu button. Default: false | `false` |
| showDefaultThemeSelector | `bool` | Whether to show an icon to select the default theme/bookmark (of a logged in user). | `true` |
| showLayerAfterChangeTheme | `bool` | Whether to show the LayerTree by default after switching the theme. | `false` |
| showThemeFilter | `bool` | Wether to show the theme filter field in the top bar. | `true` |
| side | `string` | The side of the application on which to display the sidebar. | `'right'` |
| themeLayersListWindowSize | `{`<br />`  width: number,`<br />`  height: number,`<br />`}` | The default window size for the theme layers dialog.<br />- `width`: undefined<br />- `height`: undefined | `{width: 400, height: 300}` |
| width | `string` | Default width as a CSS string. | `"50%"` |

## TimeManager<a name="timemanager"></a>

Allows controlling the time dimension of temporal WMS layers.

Time dimensions are collected by the QWC Config Generator from the QGS project.
To dynamically re-query the time-dimension whenever a theme is loaded, set
the toplevel `config.json` property `dynamicallyQueryLayerDimensions` to `true` (overrideable by theme).

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| cursorFormat | `string` | The format of the time cursor label. Either `date`, `time` or `datetime`. | `"datetime"` |
| dateFormat | `string` | The date format in the time controls, i.e. YYYY-MM-DD. | `"YYYY-MM-DD[\n]HH:mm:ss"` |
| dateTimeWidgetLocation | `{"cursor", "toolbar"}` | The location of the date/time input widgets. | `'cursor'` |
| defaultAnimationInterval | `number` | The default interval for the temporal animation, in seconds. | `1` |
| defaultEnabled | `bool` | Default for TimeManager enabled when loading application. `true` or `false` | `false` |
| defaultFeatureCount | `number` | The default number of features that will be requested. | `100` |
| defaultStepSize | `number` | The default step size for the temporal animation, in step units. | `1` |
| defaultStepUnit | `string` | The default step unit for the temporal animation, one of `ms`, `s`, `m`, `d`, `M`, `y`, `10y`, `100y` | `"d"` |
| defaultTimelineDisplay | `string` | The default timeline display mode. One of `hidden`, `minimal`, `features`, `layers`. | `undefined` |
| defaultTimelineMode | `string` | The default timeline mode. One of `fixed`, `infinite`. | `"fixed"` |
| geometry | `{`<br />`  initialWidth: {number, string  },`<br />`  initialHeight: {number, string  },`<br />`  initialX: {number, string  },`<br />`  initialY: {number, string  },`<br />`  initiallyDocked: bool,`<br />`}` | Default window geometry with size, position and docking status. Positive position values (including '0') are related to top (InitialY) and left (InitialX), negative values (including '-0') to bottom (InitialY) and right (InitialX).<br />- `initialWidth`: undefined<br />- `initialHeight`: undefined<br />- `initialX`: undefined<br />- `initialY`: undefined<br />- `initiallyDocked`: undefined | `{`<br />`    initialWidth: 800,`<br />`    initialHeight: 320,`<br />`    initiallyDocked: true`<br />`}` |
| markerConfiguration | `{`<br />`  markersAvailable: bool,`<br />`  gradient: [string],`<br />`  markerOffset: array,`<br />`  markerPins: bool,`<br />`}` | The feature marker configuration.<br />- `markersAvailable`: undefined<br />- `gradient`: undefined<br />- `markerOffset`: undefined<br />- `markerPins`: undefined | `{`<br />`    markersAvailable: true,`<br />`    gradient: ["#f7af7d", "#eacc6e", "#fef89a", "#c5e09b", "#a3d29c", "#7cc096", "#79c8c5", "#34afce"],`<br />`    markerOffset: [0, 0],`<br />`    markerPins: true`<br />`}` |
| stepUnits | `[string]` | The available temporal animation step units. | `["s", "m", "h", "d", "M", "y"]` |

## TopBar<a name="topbar"></a>

Top bar, containing the logo, searchbar, task buttons and app menu.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| appMenuClearsTask | `bool` | Whether opening the app menu clears the active task. | `undefined` |
| appMenuDisplayMode | `{"normal", "compact", "icononly"}` | App-Menu display mode. Only available for desktop client. | `'normal'` |
| appMenuFilterField | `bool` | Whether to display the filter field in the app menu. | `undefined` |
| appMenuHidden | `bool` | Whether to hide the app menu (useful primarely as a theme specific setting). | `undefined` |
| appMenuIconOnly | `bool` | Whether to display an icon-only app menu. | `undefined` |
| appMenuShortcut | `string` | The shortcut for tiggering the app menu, i.e. alt+shift+m. | `undefined` |
| appMenuVisibleOnStartup | `bool` | Whether to open the app menu on application startup. | `undefined` |
| logoFormat | `string` | The logo file format. | `"svg"` |
| logoSrc | `string` | The logo image URL if a different source than the default `assets/img/logo.<ext>` and `assets/img/logo-mobile.<ext>` is desired. | `undefined` |
| logoUrl | `string` | The hyperlink to open when the logo is clicked. | `undefined` |
| menuItems | `array` | The menu items. Refer to the corresponding chapter of the viewer documentation and the sample config.json. | `[]` |
| registerTaskSearchProvider | `bool` | Whether to register a search provider which allows searching menu tasks through the global search field. | `undefined` |
| searchOptions | `{`<br />`  allowAddLayerAsGroup: bool,`<br />`  allowSearchFilters: bool,`<br />`  extraCoordinateSearchCrs: {array, string  },`<br />`  focusOnStartup: bool,`<br />`  hideResultLabels: bool,`<br />`  highlightStyle: {`<br />`    strokeColor: array,`<br />`    strokeWidth: number,`<br />`    strokeDash: array,`<br />`    fillColor: array,`<br />`  },`<br />`  minScaleDenom: number,`<br />`  resultLimit: number,`<br />`  sectionsDefaultCollapsed: bool,`<br />`  showHighlightMarker: bool,`<br />`  showLayerAfterChangeTheme: bool,`<br />`  showLayerResultsBeforePlaces: bool,`<br />`  showResultInSearchText: bool,`<br />`  zoomToLayers: bool,`<br />`}` | Options passed down to the search component.<br />- `allowAddLayerAsGroup`: Whether to show an icon to add a layer result as a group (i.e. with visible sublayers).<br />- `allowSearchFilters`: Whether to show the search filter widget.<br />- `extraCoordinateSearchCrs`: List of additional CRS for which the coordinate search should display results. Alternatively, the string `mousecrs` to indicate the CRS listed in `additionalMouseCrs` of the current theme.<br />- `focusOnStartup`: Whether to focus the search field on startup.<br />- `hideResultLabels`: Whether to hide the result labels on the map.<br />- `highlightStyle`: The style used for highlighting search result geometries.<br />- `minScaleDenom`: Minimum scale denominator when zooming to search result.<br />- `resultLimit`: Result count limit which is passed to the search provider.<br />- `sectionsDefaultCollapsed`: Whether to collapse search sections by default.<br />- `showHighlightMarker`: Whether to show a highlight marker in the center of the search result geometry.<br />- `showLayerAfterChangeTheme`: Whether to show the layer tree after selecting a theme result.<br />- `showLayerResultsBeforePlaces`: Whether to show layer results before pkaces in the result menu.<br />- `showResultInSearchText`: Whether to replace the search text with the selected search result text.<br />- `zoomToLayers`: Whether to zoom to layer search results. | `{`<br />`    allowAddLayerAsGroup: true,`<br />`    showHighlightMarker: true,`<br />`    showResultInSearchText: true,`<br />`    minScaleDenom: 1000`<br />`}` |
| toolbarItems | `array` | The toolbar. Refer to the corresponding chapter of the viewer documentation and the sample config.json. | `[]` |
| toolbarItemsShortcutPrefix | `string` | The keyboard shortcut prefix for triggering toolbar tasks. I.e. alt+shift. The task are then triggered by <prefix>+{1,2,3,...} for the 1st, 2nd, 3rd... toolbar icon. | `undefined` |

## TourGuide<a name="tourguide"></a>

Launches a tour guide of the application, as configured by a configuration file.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| tourGuideUrl | `string` | Url of the Tourguide JSON configuration. | `undefined` |

## ValueTool<a name="valuetool"></a>

Displays raster band values of active raster layers at the hovered mouse position,
queried via GetFeatureInfo.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| enabled | `bool` | The number of decimal places to display for elevation values. | `undefined` |
| geometry | `{`<br />`  initialWidth: {number, string  },`<br />`  initialHeight: {number, string  },`<br />`  initialX: {number, string  },`<br />`  initialY: {number, string  },`<br />`  initiallyDocked: bool,`<br />`  side: string,`<br />`}` | Default window geometry with size, position and docking status. Positive position values (including '0') are related to top (InitialY) and left (InitialX), negative values (including '-0') to bottom (InitialY) and right (InitialX).<br />- `initialWidth`: undefined<br />- `initialHeight`: undefined<br />- `initialX`: undefined<br />- `initialY`: undefined<br />- `initiallyDocked`: undefined<br />- `side`: undefined | `{`<br />`    initialWidth: 240,`<br />`    initialHeight: 320,`<br />`    initialX: 0,`<br />`    initialY: 0,`<br />`    initiallyDocked: false,`<br />`    side: 'left'`<br />`}` |

## View3D<a name="view3d"></a>

Displays a 3D map view.

See [3D View](../../topics/View3D).

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| controlsPosition | `string` | The position of the navigation controls. Either `top` or `bottom`. | `'top'` |
| controlsSpeed | `{`<br />`  pan: number,`<br />`  tilt: number,`<br />`  zoom: number,`<br />`}` | The pan/tilt/zoom speed when navigating with the respective map controls.<br />- `pan`: undefined<br />- `tilt`: undefined<br />- `zoom`: undefined | `{pan: 1, tilt: 1, zoom: 1}` |
| defaultColorLayerVisibility | `bool` | Whether 2D layers should be visible by default when opening the 3D view. | `false` |
| defaultFov | `number` | The default field of view (`20`: min, `100`: max). | `30` |
| defaultLabelOffset | `number` | The default offset (=leader line length) for labels. | `80` |
| defaultPointSize | `number` | The default point size for point cloud tiles (`0`: min, `20`: max). Automatic size computation when the value is `0`. | `0` |
| defaultSceneQuality | `number` | The default scene quality factor (`20`: min, `100`: max). | `100` |
| defaultSync2dLayers | `bool` | Whether to enable synchronization of 2D layer states (visibility, opacity) to the 3D view by default. | `undefined` |
| forceAllowInspector | `bool` | Whether to allow opening the inspector in production environment. | `false` |
| geometry | `{`<br />`  initialWidth: {number, string  },`<br />`  initialHeight: {number, string  },`<br />`  initialX: {number, string  },`<br />`  initialY: {number, string  },`<br />`  initiallyDocked: bool,`<br />`}` | Default window geometry.<br />- `initialWidth`: undefined<br />- `initialHeight`: undefined<br />- `initialX`: undefined<br />- `initialY`: undefined<br />- `initiallyDocked`: undefined | `{`<br />`    initialWidth: 600,`<br />`    initialHeight: 800,`<br />`    initialX: 0,`<br />`    initialY: 0,`<br />`    initiallyDocked: true`<br />`}` |
| mouseButtons | `{`<br />`  left: string,`<br />`  middle: string,`<br />`  right: string,`<br />`}` | Mouse buttons assignment. You can assign `pan`, `rotate`, `zoom` to each button.<br />- `left`: undefined<br />- `middle`: undefined<br />- `right`: undefined | `{`<br />`    left: 'pan',`<br />`    middle: 'zoom',`<br />`    right: 'rotate'`<br />`}` |
| pluginOptions | `object` | Options to pass to the 3D plugins, in the form `{"<PluginName>": {<options>}}`.<br />Refer to the documentation of the <a href="#plugins3d">3D plugins</a> for settable options. | `{}` |

## VisibilityPresets<a name="visibilitypresets"></a>

Allows managing custom user visibility presets, which are storing the currently selected layers without location or
zoom level.

Visibility presets are only allowed for authenticated users.

Requires `permalinkServiceUrl` to point to a `qwc-permalink-service` with tables setup for visibility presets
(see `qwc-permalink-service` documentation for details).

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| openOnClick | `bool` | Whether to directly open the bookmark on click / middle click, instead of showing dedicated open buttons. | `undefined` |
| side | `string` | The side of the application on which to display the sidebar. | `'right'` |

## ZoomButton<a name="zoombutton"></a>

Map button for zooming the map.

Two specific plugins exist: ZoomInPlugin and ZoomOutPlugin, which are instances of ZoomButton for the respective zoom directions.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| enableZoomByBoxSelection | `bool` | Enable zoom in or out by box selection. | `undefined` |
| position | `number` | The position slot index of the map button, from the bottom (0: bottom slot). | `undefined` |
| themeFlagBlacklist | `[string]` | Omit the button in themes matching one of these flags. | `undefined` |
| themeFlagWhitelist | `[string]` | Only show the button in themes matching one of these flags. | `undefined` |

---
# Map support plugins<a name="mapSupportPlugins"></a>

These plugins must be listed as children of the [Map](#map) plugin.

## EditingSupport<a name="editingsupport"></a>

Editing support for the map component.

## LocateSupport<a name="locatesupport"></a>

GPS locate support for the map component.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| drawCircle | `bool` | Whether to draw an accuracy circle around the location point. | `true` |
| followScale | `number` | Scale denominator to zoom to when entering follow mode. If not set, the map zoom level is not changed. | `undefined` |
| metric | `bool` | Whether to display the accuracy in meters (`true`) or in feet (`false`). | `true` |
| showPopup | `bool` | Whether to show a popup displaying accuracy information when clicking on the location point. | `false` |
| startupMode | `string` | The geolocation startup mode. Either `DISABLED`, `ENABLED` or `FOLLOWING`. | `"DISABLED"` |
| stopFollowingOnDrag | `bool` | Whether to stop following when the map is dragged. | `false` |
| trackingOptions | `object` | Tracking options, as documented in the [HTML5 Geolocation spec](https://www.w3.org/TR/geolocation-API/#position_options_interface) | `{`<br />`    maximumAge: 2000,`<br />`    enableHighAccuracy: true,`<br />`    timeout: 10000`<br />`}` |

## MeasurementSupport<a name="measurementsupport"></a>

Measurement support for the map component.

## RedliningSupport<a name="redliningsupport"></a>

Redlining support for the map component.

## SnappingSupport<a name="snappingsupport"></a>

Snapping support for the map component.

---
# 3D Plugins<a name="plugins3d"></a>

These plugins must be listed as children of the [View3D](#view3d) plugin.

## BackgroundSwitcher3D<a name="backgroundswitcher3d"></a>

Map button for switching the background layer of the 3D map.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| buttonClickAction | `string` | The button click action, either `select` or `cycle`. | `'select'` |
| buttonDisplayMode | `string` | The button display mode, either `button` or `thumbnail`. | `'button'` |
| position | `number` | The position slot index of the map button, from the bottom (0: bottom slot). | `0` |
| showGroupThumbnails | `bool` | Whether to show the thumbnails of the group children when hovering a group item. | `undefined` |
| showOpacitySlider | `bool` | Whether to show a slider to control the background opacity. | `true` |

## BottomBar3D<a name="bottombar3d"></a>

Bottom bar of the 3D map, displaying coordinates, projection, etc.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| displayCoordinates | `bool` | Whether to display the coordinates in the bottom bar. | `true` |

## Compare3D<a name="compare3d"></a>

Split-screen and compare objects in the 3D map.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| arrowScale | `number` | Scale factor for the arrow size. | `1` |

## Draw3D<a name="draw3d"></a>

Draw objects in the 3D map.

## ExportObjects3D<a name="exportobjects3d"></a>

Export objects from the 3D map.

## HideObjects3D<a name="hideobjects3d"></a>

Hide objects in the 3D map.

## Identify3D<a name="identify3d"></a>

Query attributes of objects in the 3D map.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| geometry | `{`<br />`  initialWidth: {number, string  },`<br />`  initialHeight: {number, string  },`<br />`  initialX: {number, string  },`<br />`  initialY: {number, string  },`<br />`  initiallyDocked: bool,`<br />`  side: string,`<br />`}` | Default window geometry with size, position and docking status. Positive position values (including '0') are related to top (InitialY) and left (InitialX), negative values (including '-0') to bottom (InitialY) and right (InitialX).<br />- `initialWidth`: undefined<br />- `initialHeight`: undefined<br />- `initialX`: undefined<br />- `initialY`: undefined<br />- `initiallyDocked`: undefined<br />- `side`: undefined | `{`<br />`    initialWidth: 240,`<br />`    initialHeight: 320,`<br />`    initialX: 0,`<br />`    initialY: 0,`<br />`    initiallyDocked: false,`<br />`    side: 'left'`<br />`}` |
| tileInfoServiceUrl | `string` | URL to service for querying additional tile information.<br />Can contain the `{tileset}` and `{objectid}` placeholders.<br />Expected to return a JSON dict with attributes. | `undefined` |

## LayerTree3D<a name="layertree3d"></a>

Layer and object tree for the 3D map

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| groupTogglesSublayers | `bool` | Whether toggling a group also toggles all sublayers. | `undefined` |
| importedTilesBaseUrl | `string` | Base URL of imported tile sets. | `':/'` |
| side | `string` | The side of the application on which to display the sidebar. | `'right'` |
| width | `string` | The initial width of the layertree, as a CSS width string. | `'25em'` |

## MapCopyright3D<a name="mapcopyright3d"></a>

Displays layer attributions in the bottom right corner of the 3D map.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| prefixCopyrightsWithLayerNames | `bool` | Whether to prepend the layer name to the attribution string. | `undefined` |
| showThemeCopyrightOnly | `bool` | Whether to only display the attribution of the theme, omitting external layers. | `undefined` |

## MapExport3D<a name="mapexport3d"></a>

Export the 3D map image to raster formats.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| formats | `[string]` | Export layout format mimetypes. Only the default values are supported. | `['image/jpeg', 'image/png', 'image/tiff', 'application/pdf']` |

## MapLight3D<a name="maplight3d"></a>

Control the map illumination.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| defaultDay | `number` | Default viewer day (1-365) | `182` |
| defaultTime | `string` | Default viewer time (00:00-23:59) | `'12:00'` |
| showAdvanced | `bool` | Show advanced controls | `true` |

## Measure3D<a name="measure3d"></a>

Measure in the 3D map.

## MeasureObjects3D<a name="measureobjects3d"></a>

Displays the measurements of the oriented bounds of objects selected in the 3D map.

## OverviewMap3D<a name="overviewmap3d"></a>

Overview map for the 3D map.

## Settings3D<a name="settings3d"></a>

Settings panel for the 3D map.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| showPointSizeSlider | `bool` | Whether to show a slider to set the point size for point cloud tiles. | `false` |

## SunExposure3D<a name="sunexposure3d"></a>

Compute sun exposure of terrain and objects within a selected area on the 3D map.

## TopBar3D<a name="topbar3d"></a>

Top bar of the 3D map, including the search bar, tool bar and menu.

| Property | Type | Description | Default value |
|----------|------|-------------|---------------|
| menuItems | `array` | The menu items, in the same format as the 2D `TopBar` menu items.<br />You can include entries for the View3D plugins.<br />You can also include entries for 2D plugins which are compatible with the 3D view (i.e. `ThemeSwitcher`, `Share`, etc.),<br />these will be displayed only in fullsceen 3D mode. | `undefined` |
| searchOptions | `{`<br />`  minScaleDenom: number,`<br />`}` | Options passed down to the search component.<br />- `minScaleDenom`: Minimum scale denominator when zooming to search result. | `{`<br />`    minScaleDenom: 1000`<br />`}` |
| toolbarItems | `array` | The toolbar, in the same format as the 2D `TopBar` toolbar items.<br />You can include entries for the View3D plugins.<br />You can also include entries for 2D plugins which are compatible with the 3D view (i.e. `ThemeSwitcher`, `Share`, etc.),<br />these will be displayed only in fullsceen 3D mode. | `undefined` |

## Viewshed3D<a name="viewshed3d"></a>

Compute 3D viewsheds.

---
# Extra plugins<a name="extraPlugins"></a>

These plugins are not enabled in the stock viewer, and must be enabled in a custom viewer build.

## PlotInfoTool<a name="plotinfotool"></a>

Plugin for requesting plot information, including Swiss Public-law Restrictions on landownership (PLR) cadastre.

**`config.json` sample configuration:**

```
{
  "name": "PlotInfoTool",
  "cfg": {
    "toolLayers": ["<layer_name>", ...],
    "infoQueries": [
      {
        "key": "plotdescr",
        "titleMsgId": "plotdescr.title",
        "query": "/plot/$egrid$",
        "pdfQuery": null,
        "urlKey": "cadastre_egrid"
      },
      {
        "key": "oereb",
        "titleMsgId": "oereb.title",
        "query": "/oereb/json/$egrid$",
        "pdfQuery": "/oereb/pdf/$egrid$",
        "pdfTooltip": "oereb.requestPdf",
        "urlKey": "oereb_egrid",
        "cfg": {
          "subthemes": {
            "LandUsePlans": ["Grundnutzung", "Überlagerungen", "Linienbezogene Festlegungen", "Objektbezogene Festlegungen"]
          }
        }
      }
    ]
  }
}
```
Where:

* `toolLayers`: List of layers to load when activating tool.
* `infoQueries`: List of additional info queries to offer in the dialog (PLR cadastre query is built-in). By default, these render some HTML data in an iframe. If a custom component is needed for rendering the result, see configuration in `appConfig.js` below.
  - `key`: A unique key name.
  - `title`: The human visible title.
  - `titleMsgId`: Instead of `title`, a message id for the title which will be looked up in the translations.
  - `query`: The query to perform to retreive the info. Must return HTML, which is then rendered in an iframe. `$egrid$` is replaced with the EGRID of the current plot. If the specified URL is relative, it is resolved with respect to `plotInfoService` as defined in `config.json`.
  - `pdfQuery`: Optional query to retreive a PDF report, which is then presented as a download the the user. Again, `$egrid$` is replaced with the EGRID of the current plot.
  - `pdfTooltip`: Message id for the pdf button tooltip.
  - `urlKey`: Optional query parameter key name. If QWC2 is started with `<urlKey>=<egrid>` in the URL, the plot info tool is automatically enabled and the respective query performed.
  - `cfg`: Arbitrary custom config to pass to a custom component, see `appConfig.js` configuration below.

**`appConfig.js` configuration:**

Sample `PlotInfoToolPlugin` configuration, as can be defined in the `cfg` section of `pluginsDef` in `appConfig.js`:

```
PlotInfoToolPlugin: {
  themeLayerRestorer: require('./themeLayerRestorer'),
  customInfoComponents: {
    oereb: require('qwc2-extra/components/OerebDocument')
  }
}
```
Where:

* `themeLayerRestorer`: Function which restores theme layers, used for loading the `toolLayers` specified in the configuration in `config.json`. See `themeLayerRestorer` in the [sample `appConfig.js`](https://github.com/qgis/qwc2-demo-app/blob/master/js/appConfig.js).
* `customInfoComponents`: Customized components for rendering plot info query results. The `key` specifies a the info query for which this component should be used, as specified in `infoQueries` in config.json (see above). An example of a minimal custom component:

      class CustomPlotInfoComponent extends React.Component {
        static propTypes = {
          data: PropTypes.object, // PropType according to format of data returned by the specified query URL
          config: PropTypes.object // Custom configuration
        }
        render() {
          return (<div>{this.props.data.field}</div>);
        }
      };

      module.exports = CustomPlotInfoComponent;

