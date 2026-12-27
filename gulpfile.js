import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import gulp from 'gulp';
import * as dartSass from 'sass';
import gulpSass from 'gulp-sass';
import concat from 'gulp-concat';
import cleanCSS from 'gulp-clean-css';
import autoprefixer from 'gulp-autoprefixer';
import uglify from 'gulp-uglify';
import pump from 'pump';
import browserSyncModule from 'browser-sync';
import { generateSW } from 'workbox-build';

const sass = gulpSass(dartSass);
const browserSync = browserSyncModule.create();

gulp.task('browser-sync', function () {
    browserSync.init({
        server: {
            baseDir: './',
        },
        // Replace the real service worker with one that does nothing, so that
        // local changes aren't hidden by its cache.
        middleware: [{
            route: '/service-worker.js',
            handle: function (req, res) {
                res.setHeader('Content-Type', 'text/javascript');
                res.end("self.addEventListener('install', () => self.skipWaiting());");
            },
        }],
    });
});

gulp.task('sass', function () {
    return gulp.src('scss/**/*.scss', { sourcemaps: true })
        .pipe(sass().on('error', sass.logError))
        .pipe(gulp.dest('css', { sourcemaps: '../maps' }));
});

gulp.task('minify-css', function () {
    return gulp.src([
        'css/normalize.min.css',
        'css/font-awesome.min.css',
        'css/main.css',
    ])
        .pipe(cleanCSS({
            compatibility: '*',
            keepSpecialComments: '0',
        }))
        .pipe(autoprefixer({
            cascade: false,
        }))
        .pipe(concat('style.min.css'))
        .pipe(gulp.dest('css'))
        .pipe(browserSync.reload({
            stream: true,
        }));
});

gulp.task('minify-js', function (cb) {
    pump([
        gulp.src('js/main.js'),
        uglify(),
        concat('main.min.js'),
        gulp.dest('js'),
    ], cb);
});

// Set the ?v= parameter on local CSS and JS links to a hash of the file.
gulp.task('cache-bust', async function () {
    const assetLink = /((?:href|src)=")([^":?]+\.(?:css|js))(?:\?v=[^"]*)?"/g;

    for (const page of ['index.html', 'resume.html', '404.html']) {
        const html = await readFile(page, 'utf8');
        const hashes = {};

        for (const [, , asset] of html.matchAll(assetLink)) {
            hashes[asset] = createHash('md5').update(await readFile(asset)).digest('hex');
        }

        const updated = html.replace(assetLink, (match, attribute, asset) => (
            `${attribute}${asset}?v=${hashes[asset]}"`
        ));

        if (updated !== html) {
            await writeFile(page, updated);
        }
    }
});

gulp.task('sw', async function () {
    const { count, size, warnings } = await generateSW({
        globDirectory: './',
        globPatterns: [
            '*.html',
            'css/style.min.css',
            'fonts/*.woff2',
            'img/dist/**/*',
            'js/main.min.js',
        ],
        globIgnores: ['node_modules/**', 'service-worker.html'],
        swDest: 'service-worker.js',
        // Match precached files despite the ?v= cache-busting parameter.
        ignoreURLParametersMatching: [/^v$/, /^utm_/, /^fbclid$/],
        cleanupOutdatedCaches: true,
        importScripts: ['js/sw-cleanup.js'],
        clientsClaim: true,
        skipWaiting: true,
        inlineWorkboxRuntime: true,
        sourcemap: false,
    });

    warnings.forEach((warning) => console.warn(warning));
    console.log(`Precaching ${count} files, ${(size / 1024).toFixed(0)} KB`);
});

gulp.task('build', gulp.series(
    'sass',
    'minify-css',
    'minify-js',
    'cache-bust',
    'sw',
));

gulp.task('watch', gulp.series(
    'build',
    function (done) {
        gulp.watch('scss/**/*.scss', gulp.series('sass'));
        gulp.watch(['css/**/*.css', '!css/style.min.css'], gulp.series('minify-css', 'cache-bust'));
        gulp.watch(['js/**/*.js', '!js/main.min.js'], gulp.series('minify-js', 'cache-bust', function (cb) {
            browserSync.reload();
            cb();
        }));
        gulp.watch('**/*.html').on('change', browserSync.reload);
        done();
    },
    'browser-sync',
));

gulp.task('default', gulp.series('build'));
