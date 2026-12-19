# ScanLite — High Resolution Scanner

React + TypeScript + Vite + Capacitor starter for Android and Web.

Included: camera/gallery import, Android native camera capture (quality 100), preservation of original image, grayscale/B&W presets, image dimension display, OpenSeadragon pan/pinch zoom, multi-page PDF export, IndexedDB storage. No OCR.

Run: `npm install && npm run dev`
Android: `npx cap add android && npm run android:sync && npm run android:open`

Limitations: OpenSeadragon currently zooms the full-resolution image, not a generated tiled Deep Zoom pyramid. OpenCV edge detection, four-corner correction and perspective warp are not yet implemented. Camera quality 100 does not guarantee sensor maximum resolution. OpenSeadragon navigation assets currently use a CDN; vendor locally for fully offline use. IndexedDB can be cleared by the browser. Validate image dimensions and output quality on target devices.
