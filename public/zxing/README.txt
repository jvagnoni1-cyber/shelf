zxing_reader-<version>.wasm is the barcode decoder from the zxing-wasm npm
package (node_modules/zxing-wasm/dist/reader/zxing_reader.wasm), MIT licence
(zxing-cpp: Apache 2.0). It is served from Shelf itself so the scanner never
loads code from another site. When upgrading zxing-wasm, copy the new file
with the new version in its name and update components/barcode-scanner.tsx.
