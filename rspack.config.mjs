// @ts-nocheck
import path from 'node:path';
import URL from 'node:url';
import { execaSync } from 'execa';
import { fileURLToPath } from 'node:url';
import { defineConfig } from '@rspack/cli';
import { rspack } from '@rspack/core';
import { ReactRefreshRspackPlugin } from '@rspack/plugin-react-refresh';
// import oxlint  from 'unplugin-oxlint/webpack';
//import { OxLintWebpackPlugin } from "oxlint-rspack-plugin";
import { OxLintWebpackPlugin } from "./dev/compile/oxlint-rspack-plugin/index.js";
import { RsdoctorRspackPlugin } from '@rsdoctor/rspack-plugin';
import { CopyRspackPlugin }  from '@rspack/core';
import {InjectManifest}  from '@aaroon/workbox-rspack-plugin';


const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isDev = process.env.NODE_ENV === 'development';

// Target browsers, see: https://github.com/browserslist/browserslist
const targets = ['last 2 versions', '> 0.2%', 'not dead', 'Firefox ESR']; //, 'baseline widely available'];

let gitVersions =
{
  shortHash: '#DEV'
  , numCommits: '~inf~'
  , dirty: true
}
if(!isDev){
  gitVersions = {
    shortHash: execaSync('git', ['rev-parse', '--short', 'HEAD']).stdout
    , numCommits: execaSync('git', ['rev-list', 'HEAD', '--count']).stdout
    , dirty: execaSync('git', ['status', '-s', '-uall']).stdout.length > 0
  }
};


export default defineConfig({
  context: __dirname,
  output: {
    path: path.resolve(__dirname, 'dist/web'),
    filename: 'static/[name].[contenthash].js',
    cssFilename: 'static/[name].[contenthash].css',
    assetModuleFilename: 'static/assets/[name].[contenthash][ext]',
  },
  devServer: {
    port: 3000,
    open: false, // open: ['/my-page', '/another-page']
    setupMiddlewares: (middlewares) => {
      middlewares.unshift({
        name: 'local-redir',
        // `path` is optional
        path: '/',
        middleware: (req, res, next) => {
          const parsedUrl = URL.parse(req.url);
          const path = parsedUrl.pathname;
          if(path === '/') return next();
          if(path.startsWith('/app/')) return next();
          if(path.match(/[.]/)) return next();
          let redir = `/?${req.url}` //`/?${req.path}`;
          res.redirect(302, redir);
        },
      });
      return middlewares;
    },
    proxy: [
      {
        context: ['/app'],
        target: 'http://web:9980',
        changeOrigin: true,
      },
    ],
    // devMiddleware: {
    //   writeToDisk: (filePath) => {
    //       //console.log('#######', filePath)
    //       return /[/]sw[.]js$/.test(filePath)},
    // },
  },
  entry: {
    main: './src/web/main.jsx',
  },
  resolve: {
    extensions: ['.js', '.jsx', '.mjs'], //'.ts', '.tsx',
    modules: ['node_modules', 'src']
  },
  module: {
    rules: [
      {
        test: /\.mp4$/,
        type: 'asset/resource', // Or 'asset/inline'
      },
      {
        test: /\.svg$/,
        resourceQuery: /url/,
        type: 'asset',
      },
      {
        test: /\.svg$/,
        issuer: /\.[jt]sx?$/,
        resourceQuery: { not: /url/ },
        use: [{loader: '@svgr/webpack', options: { icon: true }}],
      },
      {
        test: /\.(jpg|jpeg|png|gif|webp)$/,
        type: 'asset',
      },
      {
        test: /\.md$/,
        type: 'asset/source',
      },
      {
        test: /\.woff2$/,
        type: 'asset/resource',
        generator: {
          filename: 'static/fonts/[name].[hash:8][ext]'
        }
      },
      {
        test: /\.css$/,
        type: 'css/auto'
      },
      {
        test: /\.(jsx?|tsx?)$/,
        //exclude: /node_modules[\\/]core-js/,
        include: path.resolve(__dirname,'src/'),
        use: [
          {
            loader: 'builtin:swc-loader',
            /** @type {import('@rspack/core').SwcLoaderOptions} */
            options: {
              env: {
                //mode: 'entry',
                mode: 'usage',
                coreJs: '3.47.0',
                targets
              },
              jsc: {
                //externalHelpers: true, //BUG in bundler
                parser: {
                  syntax: 'typescript',
                  tsx: true,
                },
                transform: {
                  react: {
                    runtime: 'automatic',
                    development: isDev,
                    refresh: isDev,
                    useBuiltins: true,
                  },
                },
                experimental: {
                  plugins: [
                    //[path.resolve(__dirname, "dev/compile/api-call/target/wasm32-wasip1/release/api_call.wasm"), {}],
                  ]
                }
              },
            },
          },
        ],
      },
    ],
  },
  plugins: [
    //oxlint(),
    process.env.RSDOCTOR &&
      new RsdoctorRspackPlugin({
        // plugin options
      }),
    new OxLintWebpackPlugin(),
    new CopyRspackPlugin({
      patterns: [
        { from: 'src/web/public', to: '.' }, // Copies everything in 'public' to root of 'dist'
      ],
    }),
    new InjectManifest({
      swSrc: './src/web/sw.js',
      swDest: './sw.js',
      maximumFileSizeToCacheInBytes: 10_000_000,
    }),
    new rspack.HtmlRspackPlugin({
      template: './src/web/index.html',
    }),
    isDev ? new ReactRefreshRspackPlugin() : null,
    new rspack.CircularDependencyRspackPlugin({
      failOnError: true,
      exclude: /node_modules/,
    }),
    new rspack.experiments.VirtualModulesPlugin({
      'node_modules/git-version.js': `module.exports =  ${JSON.stringify(gitVersions)}`,
    }),
    new rspack.ProvidePlugin({
      API: [path.resolve(path.join(__dirname, 'src/azlib/api.mjs')), 'API']
      , letIn: [path.resolve(path.join(__dirname, 'src/azlib/helpers.mjs')), 'letIn']
      , later: [path.resolve(path.join(__dirname, 'src/azlib/helpers.mjs')), 'later']
      , defer: [path.resolve(path.join(__dirname, 'src/azlib/helpers.mjs')), 'defer']
      , classes: [path.resolve(path.join(__dirname, 'src/azlib/helpers.mjs')), 'classes']
      , applyEx: [path.resolve(path.join(__dirname, 'src/azlib/helpers.mjs')), 'applyEx']
      , range: [path.resolve(path.join(__dirname, 'src/azlib/helpers.mjs')), 'range']
      , DBG: [path.resolve(path.join(__dirname, 'src/azlib/helpers.mjs')), 'DBG']
      , setter: [path.resolve(path.join(__dirname, 'src/azlib/helpers.mjs')), 'setter']
      , cmp: [path.resolve(path.join(__dirname, 'src/azlib/helpers.mjs')), 'cmp']
      , isPlainObject: [path.resolve(path.join(__dirname, 'src/azlib/helpers.mjs')), 'isPlainObject']
    }),
  ].filter(Boolean),

  ignoreWarnings: [
    { module: /node_modules[\\/]file-type/ }
  ],

  optimization: {
    minimizer: [
      new rspack.SwcJsMinimizerRspackPlugin(),
      //new rspack.LightningCssMinimizerRspackPlugin({
        //minimizerOptions: { targets },
      //}),
    ],
  },
  experiments: {
    css: true,
    //lazyBarrel: false,
  },

});
