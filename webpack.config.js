const CopyWebpackPlugin = require('copy-webpack-plugin');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const path = require('path');
const webpack = require('webpack');
const availableLanguages = require('./static/translations/tsconfig.json').languages;
const {BundleAnalyzerPlugin} = require('webpack-bundle-analyzer');

const today = new Date();
const buildDate = today.getFullYear() + "." + String(1 + today.getMonth()).padStart(2, '0') + "." + String(today.getDate()).padStart(2, '0');

module.exports = (env, argv) => {
    const isProd = argv.mode === "production";

    return {
        entry: {
            QWC2App: path.resolve(__dirname, 'app.jsx')
        },
        output: {
            hashFunction: 'sha256',
            path: path.resolve(__dirname, 'prod'),
            filename: 'dist/QWC2App.js',
            assetModuleFilename: 'dist/[hash][ext][query]',
            clean: true
        },
        watchOptions: {
            ignored: /node_modules(\\|\/)(?!qwc2)/
        },
        devtool: isProd ? 'source-map' : 'inline-source-map',
        optimization: {
            minimize: isProd
        },
        devServer: {
            static: [
                {
                    directory: path.resolve(__dirname, 'static'),
                    publicPath: '/'
                }
            ],
            compress: true,
            hot: true,
            port: 8080
        },
        resolve: {
            extensions: [".mjs", ".js", ".jsx"],
            alias: {
            },
            fallback: {
                path: require.resolve("path-browserify")
            }
        },
        snapshot: {
            managedPaths: [/(.*(\\|\/)node_modules(\\|\/)(?!qwc2))/]
        },
        ignoreWarnings: [
            {
                module: /node_modules[\\/]maplibre-gl/,
                message: /Critical dependency: the request of a dependency is an expression/
            },
            {
                module: /node_modules[\\/]@panoramax[\\/]web-viewer/,
                message: /Critical dependency: the request of a dependency is an expression/
            }
        ],
        plugins: [
            new webpack.DefinePlugin({
                'process.env': {
                    NODE_ENV: JSON.stringify(argv.mode),
                    BuildDate: JSON.stringify(buildDate),
                    AvailableLanguages: JSON.stringify(availableLanguages)
                }
            }),
            new webpack.NormalModuleReplacementPlugin(/openlayers$/, path.join(__dirname, "libs", "openlayers")),
            new HtmlWebpackPlugin({
                template: path.resolve(__dirname, "index.html"),
                build: buildDate,
                hash: true
            }),
            new CopyWebpackPlugin({
                patterns: [
                    { from: 'static' }
                ]
            }),
            env.ANALYZE === "1" ? new BundleAnalyzerPlugin({
                analyzerMode: 'server',   // opens browser automatically
                openAnalyzer: true,       // ensures browser launches
                generateStatsFile: true  // optional, creates stats.json
            }) : null
        ],
        module: {
            rules: [
                {
                    test: /\.m?js$/,
                    include: /node_modules[\\/]@photo-sphere-viewer/,
                    resolve: {
                        alias: {
                            three$: path.resolve(__dirname, 'node_modules/@photo-sphere-viewer/core/node_modules/three')
                        }
                    }
                },
                {
                    test: /\.css$/,
                    oneOf: [
                        {
                            with: { type: 'css' },
                            use: [
                                {
                                    loader: 'css-loader',
                                    options: { exportType: 'css-style-sheet' }
                                }
                            ]
                        },
                        {
                            use: [
                                {loader: 'style-loader'},
                                {loader: 'css-loader'}
                            ]
                        }
                    ]
                },
                {
                    test: /(.woff|.woff2|.png|.jpg|.gif|.svg|.glb)/,
                    type: 'asset/inline'
                },
                {
                    test: /\.jsx?$/,
                    exclude: /node_modules(\\|\/)(?!qwc2)/,
                    use: {
                        loader: 'babel-loader',
                        options: { babelrcRoots: ['.', path.resolve(__dirname, 'node_modules', 'qwc2')] }
                    }
                },
                {
                    test: /(.mjs|.js)$/,
                    type: 'javascript/auto'
                },
                {
                    test: /\.js$/,
                    enforce: "pre",
                    use: ["source-map-loader"]
                }
            ]
        }
    };
};
