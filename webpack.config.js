const path = require("path");

module.exports = {
  mode: "development",
  entry: "./src/index.js",

  devtool: "eval-cheap-module-source-map",
  cache: {
    type: "filesystem",
    buildDependencies: {
      config: [__filename],
    },
  },
  output: {
    filename: "bundle.js",
    path: path.resolve(__dirname, "dist"),
    publicPath: "/dist/",
    hotUpdateChunkFilename: "hot/hot-update.js",
    hotUpdateMainFilename: "hot/hot-update.json",
  },
  devServer: {
    static: {
      directory: path.resolve(__dirname),
      watch: {
        ignored: /dist|\.git|report|test/,
      },
    },

    devMiddleware: {
      writeToDisk: false,
    },

    hot: true,
    liveReload: true,
    compress: true,
    port: 8080,
    open: false,
  },

  // No TerserPlugin or minimize: true in development.
};
