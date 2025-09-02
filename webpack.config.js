const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');

module.exports = {
  mode: 'development',
  devtool: 'cheap-module-source-map',

  entry: {
    'popup/popup': './popup/popup.js',
    'settings/settings': './settings/settings.js',
    'content/content': './content/content.js',
    'background/service-worker': './background/service-worker.js'
  },

  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].js',
    clean: true
  },

  module: {
    rules: [
      {
        test: /\.js$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: ['@babel/preset-env']
          }
        }
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader']
      }
    ]
  },

  plugins: [
    new CopyPlugin({
      patterns: [
        {
          from: 'manifest.json',
          to: 'manifest.json'
        },
        {
          from: 'popup/popup.html',
          to: 'popup/popup.html'
        },
        {
          from: 'settings/settings.html',
          to: 'settings/settings.html'
        },
        {
          from: 'icons/*',
          to: 'icons/[name][ext]'
        },
        {
          from: 'shared/constants.js',
          to: 'shared/constants.js'
        },
        {
          from: 'shared/storage.js',
          to: 'shared/storage.js'
        },
        {
          from: 'shared/api.js',
          to: 'shared/api.js'
        }
      ]
    })
  ],

  resolve: {
    extensions: ['.js'],
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  },

  optimization: {
    splitChunks: {
      chunks: 'all',
      cacheGroups: {
        vendor: {
          test: /[\\/]node_modules[\\/]/,
          name: 'vendors',
          chunks: 'all'
        },
        shared: {
          test: /[\\/]shared[\\/]/,
          name: 'shared',
          chunks: 'all'
        }
      }
    }
  },

  // Extension-specific settings
  target: 'web',
  externals: {
    chrome: 'chrome'
  }
};