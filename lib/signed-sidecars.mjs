// Keys bind the raw ASAR header and exact relative path to the complete signed bytes.
export const signedSidecars = new Map([
  // DeepSeek Harness 0.3.0-rc.2 mac-arm64 (installer digests in sidecar-integrity.yml).
  ["ffede7148f60a18561d15a8c03f19e53585a82560328c435c7da5803a3ff6ef8", new Map(Object.entries({
    "lib/native/darwin-arm64/frame-forwarding.node": "db3b0182de7d8003c25872ee470b068dba639e9a907435ba8887ba84bb8f37ba",
    "lib/native/darwin-arm64/shared-texture-hop.node": "dcf1a1545c10fe361ebe11dabf58b04fbb19746805e33325094861b6e3df1fb9",
    "lib/native/darwin-arm64/shared-texture-ingress.node": "c5e30dc9eb356116e947736900579c3d4b690cefb400369179fbd11838c7bc58",
  }))],
  // DeepSeek Harness 0.3.0-rc.2 win-x64 (installer digests in sidecar-integrity.yml).
  ["3fa076b80b6035306e2cdfb4acd7ec9a3542d633e0705053b8889e5f167a3837", new Map(Object.entries({
    "lib/native/win32-x64/frame-forwarding.node": "05743b792c9d92b9ca8422c4240e96153c67b6151878685dd5e631f6d40e1e77",
    "lib/native/win32-x64/shared-texture-hop.node": "1959d26091dfae14f4d28853a010207eb807414983e3010f26cc8a3811de0051",
    "lib/native/win32-x64/shared-texture-ingress.node": "38608a6ac8b2604e1cd07765f6d03b0b389b22f30b24e752214e614f83b23333",
  }))],
  // DeepSeek Harness 0.3.0-rc.1 mac-arm64 (installer digests in sidecar-integrity.yml).
  ["cce83a1f4647cdcb4f05a81c33534ab402ad1606fec793c0e32236f2e739187a", new Map(Object.entries({
    "lib/native/darwin-arm64/frame-forwarding.node": "ea469775ac58a3037b5e75940ce49283cec9c9ce57f99fdf2aa44ee89d14aa13",
    "lib/native/darwin-arm64/shared-texture-hop.node": "d18ce3857d3141870cc3fc070a1d17c58892fd6f98b93eca82fd28f1adb442b9",
    "lib/native/darwin-arm64/shared-texture-ingress.node": "d9b6b0444b3de61e70f3e8527ca8ebb69c3eb5bf25895e3794b2e0e59ef8ad2a",
  }))],
  // DeepSeek Harness 0.3.0-rc.1 win-x64 (installer digests in sidecar-integrity.yml).
  ["5a418edd699f817dac1ca5f6ccd3004b186ba0e08376f787c10189b2ee94eb48", new Map(Object.entries({
    "lib/native/win32-x64/frame-forwarding.node": "c03a62116a1190e6c6d5bc5ff93eb1ded7c5b7014ba5214e2092dd7ac7dc7114",
    "lib/native/win32-x64/shared-texture-hop.node": "74526331c2a7f9a1c41acd598b40a7019793e76e20ecf2c033b50cead12015fc",
    "lib/native/win32-x64/shared-texture-ingress.node": "22341d770e0def0e18e47a412d6f57309026cd08bbfa643ff46edb0d1ae8b9e8",
  }))],
  // DataElement DSH Desktop v0.14.0 x64. Installer SHA256:
  // 11cdfb09ccf3a40563b33c397a7a3fcc9f051b9fc00dc4f9c895073315fdeb15.
  ["a73be2ca543e9ab71ac30f5da99ce670f87bc16a9f8e09a800440c5c1c493da1", new Map(Object.entries({
  "node_modules/@deepseek-ai/libreoffice-kit-win32-x64/bin/libreoffice-kit.exe": "cdf07f1fc1d14428bb24f32e6ad4d3478be084fc64518ff6fcf5ef090564d63a",
  "node_modules/@img/sharp-win32-x64/lib/libvips-42.dll": "a4a5c9ac6c3f89557b771dd889a6ea11d67c91d02b7fe8126063f4e4052a9134",
  "node_modules/@img/sharp-win32-x64/lib/libvips-cpp-8.18.7.dll": "a0d6a5614b5e23552d78454461408f6c027ed4bc1798042e912479557bced905",
  "node_modules/@img/sharp-win32-x64/lib/sharp-win32-x64-0.35.5.node": "a5d419bdc8e588fb5c1758e64198f8d467acfb5cc107b323153dfbc99fe7654b",
  "node_modules/@koromix/koffi-win32-x64/win32_x64/koffi.node": "54728635f2daea4199573d9054c6cafa690dda130ad5929214f113de8fc1927f",
  "node_modules/@vscode/ripgrep-win32-x64/bin/rg.exe": "423d17fd3206f223bd9f25b5ac1c0b1a56c47b15a3d840a3db2b7332bc33da1e",
  "node_modules/node-addon-require-builtin-win32-x64-msvc/prebuilt/win32-x64-msvc-napi-v9.node": "08c5af28b5d09b2c2432e7ebb4586cbe6cfbb72a70754de6b65b14f3ffb36e9b",
  "node_modules/node-pty/prebuilds/win32-arm64/conpty.node": "839c311fb0cb0258b9da7ca54fb709436a4ac006769100c050f3e9c8878671cd",
  "node_modules/node-pty/prebuilds/win32-arm64/conpty_console_list.node": "5cdae13e7a48118092f4fdc2d1d20d3499dd6c167e37b677f9b4be42ca5ae1db",
  "node_modules/node-pty/prebuilds/win32-x64/conpty.node": "ec06abd8ae8cd0f8b7f372d8a08505768112779ffe57d9cdec6b8d64aa1a71fd",
  "node_modules/node-pty/prebuilds/win32-x64/conpty_console_list.node": "3f9ea937a9aa5f6b541ead2d66fff92832cdfa608685925dd36eec77e10f23eb",
  "node_modules/pnpm/dist/vendor/fastlist-0.3.0-x64.exe": "21ba1db1a22c291d294faecb0b44cebadee57e903e8afc61c33a158e8c4fb97c",
  "node_modules/pnpm/dist/vendor/fastlist-0.3.0-x86.exe": "e77f05b74bdd8e6592a55d1695e6967444dfaceaf3c394a530e34e60847ad5af",
  "node_modules/pnpm/dist/reflink.win32-arm64-msvc-Q6BARPPB.node": "3e0f0daae38175b7d4ea511fbb344821d798d6bb26961ef466ece8fd0e14b2a6",
  "node_modules/pnpm/dist/reflink.win32-x64-msvc-J2TZHRQI.node": "eb3bb5012e275b05a00db064a491fe9c65d96f7972859615acd9446129fc5733",
  "node_modules/sherpa-onnx-win-x64/onnxruntime.dll": "7aadc21fe556afd0e3e30d1d9a1918e3909fad54aab135bbd678562dd5390f9b",
  "node_modules/sherpa-onnx-win-x64/onnxruntime_providers_shared.dll": "778ce486d47c89f8446c43832902b9bc784ac6904244d7bf120d079497d18e33",
  "node_modules/sherpa-onnx-win-x64/sherpa-onnx-c-api.dll": "e06bd7e8dba8d2d37713362d7a1026ebb7e036055821482850a93103b3279e88",
  "node_modules/sherpa-onnx-win-x64/sherpa-onnx-cxx-api.dll": "16906baca7f626a10dd8caafdae89f60c6d85e6cd1f53f13dc725be0e0d376ca",
  "node_modules/sherpa-onnx-win-x64/sherpa-onnx.node": "f603a69d22f196b551de292fc840e234813cbcf9a2fadf6864d0bffd3f582c4e"
}))],
  // DataElement DSH Desktop v0.14.1 Windows x64 installer SHA256
  // a9a08a577d0bb05ecf56d2b3d7fd77748b70fe9ade80a1038c0d9bdd4bbcb85b
  ["365671c27e9f7123d991888979040c3c29e69b8d31ff2e2fc562f6904f91a197", new Map(Object.entries({
  "node_modules/@deepseek-ai/libreoffice-kit-win32-x64/bin/dsoffice.exe": "4a941865d2a514df4fab88b40f0666426bb2a5abf4cb2361a06f9f577c6c86ce",
  "node_modules/@deepseek-ai/libreoffice-kit/frame-forwarding/prebuilds/win32-arm64/frame-forwarding.node": "b90633e493074c75fb2432f09ec97158233d23177d9a7e338b22947416715979",
  "node_modules/@deepseek-ai/libreoffice-kit/frame-forwarding/prebuilds/win32-x64/frame-forwarding.node": "e28c2315e23a3a1cf1c38a032f2a94e21426ab18997e54310efaa224e1227e62",
  "node_modules/@img/sharp-win32-x64/lib/libvips-42.dll": "9e27ec75c60ac6ea905b692874ea2cb7fcf27a34d8c0bc82cdc944de48fe0d73",
  "node_modules/@img/sharp-win32-x64/lib/libvips-cpp-8.18.7.dll": "3d0aa069cbdee5687115a9a07a4170a9a9bce842a8285f5d1dce590f5796a310",
  "node_modules/@img/sharp-win32-x64/lib/sharp-win32-x64-0.35.5.node": "53fc0d5858dafd8f507368ce97bfd0616583903804de2de40c97fd842eb21ca9",
  "node_modules/@koromix/koffi-win32-x64/win32_x64/koffi.node": "22d2b1facc96e41685cc3cc415b2d8c0043ebfd8d029b15bda2e94bebfde201a",
  "node_modules/@vscode/ripgrep-win32-x64/bin/rg.exe": "1c74c9863d297e9f6897e10a32eaa5a6c82fb280a59d38ca941d59f547d03253",
  "node_modules/node-addon-require-builtin-win32-x64-msvc/prebuilt/win32-x64-msvc-napi-v9.node": "eb4e42edf56eb1259c9f6cb170092de8119a2bdb5022c61f36569d41bce29015",
  "node_modules/node-pty/prebuilds/win32-arm64/conpty.node": "661a9342624d9a791cd74ce13f66c1c12b39987139a29a038a46b1e5ac6caecd",
  "node_modules/node-pty/prebuilds/win32-arm64/conpty_console_list.node": "aea8e6b8d1f6eb28e1885ab07b8473450b508e520478c5a4466412f69739e7ed",
  "node_modules/node-pty/prebuilds/win32-x64/conpty.node": "898aaf5c3c93ac031ccb5093066c005c12cff395f91e78769b0f3699ecf6241e",
  "node_modules/node-pty/prebuilds/win32-x64/conpty_console_list.node": "016b493225d27f46881920d04d79eaa330592d04dc2e55cc868890d2f6d78d4b",
  "node_modules/pnpm/dist/reflink.win32-arm64-msvc-Q6BARPPB.node": "5fadbc2facbd48c9a70593835244a1fc64de6a4c862a1fa48367381b5bf2b8d7",
  "node_modules/pnpm/dist/reflink.win32-x64-msvc-J2TZHRQI.node": "4a2289572ce32e3bd86de7372e71b9fbd04770b0ff9603cbb0c0cc47c61061b3",
  "node_modules/pnpm/dist/vendor/fastlist-0.3.0-x64.exe": "475483ebde69667f4b39e774a9340743c1471969455aaa0a931f992f753a0b9a",
  "node_modules/pnpm/dist/vendor/fastlist-0.3.0-x86.exe": "28b7c1715452f1d9a8eadef0cdb5e2b695f56a6122871553866c9db6e2a7738f",
  "node_modules/sherpa-onnx-win-x64/onnxruntime.dll": "5766c34d71c5e28744cc64966eea330dafa1b4741bd1c5866d69efbcd6beff65",
  "node_modules/sherpa-onnx-win-x64/onnxruntime_providers_shared.dll": "2d6341c8f4f27c43cfe8226ec344e17c1792e3b10e072d47e9f382440b8fbcc9",
  "node_modules/sherpa-onnx-win-x64/sherpa-onnx-c-api.dll": "671286965dacc2d0d2efb4d752c504ceb92769b088e645f3a7c8fee5099afef6",
  "node_modules/sherpa-onnx-win-x64/sherpa-onnx-cxx-api.dll": "673eeef7b4d7ccb7e93a5d1726e6379ceee157fa792c0de50c3e612723d81754",
  "node_modules/sherpa-onnx-win-x64/sherpa-onnx.node": "f6a628c90847ec063c8fc2a6be65840f59a883e75f9f4a06aa1d86d8f53ba6e7"
}))],
  // DataElement DSH Desktop v0.12.1 Windows x64 installer SHA256
  // bc1996170091c75a40d2c1022d8df7fead68632a9f8c9967cf68e4ba18fc8ca8
  ["769d3a518ac2cf329ca86af01154f6d9307f6b6ad446d77c77bd757ad62a11e7", new Map(Object.entries({
  "node_modules/@deepseek-ai/libreoffice-kit-win32-x64/bin/libreoffice-kit.exe": "f27e043eeb25c719972f5707eeee86b01a7b05dbca1744cdef2d0879bcfa48d8",
  "node_modules/@img/sharp-win32-x64/lib/libvips-42.dll": "a4a7bba74e031c3ffb35ce59831d9e68df185ec991847ca6c796370a707f5b46",
  "node_modules/@img/sharp-win32-x64/lib/libvips-cpp-8.18.7.dll": "17a39d0b15d590b433c1478c5c8f3923b80ff39e8a48f1209aeadf2b9410a446",
  "node_modules/@img/sharp-win32-x64/lib/sharp-win32-x64-0.35.5.node": "fc2a099302cf7993623c72c271a3139ce5072a511b266ed753a79028f4867ab2",
  "node_modules/@koromix/koffi-win32-x64/win32_x64/koffi.node": "c4ebd3beab8e5d910a14d6eb4d97657c8581e9a2b53e915d8a0fc77e8d940b81",
  "node_modules/@vscode/ripgrep-win32-x64/bin/rg.exe": "836dadf62c4a0b3272759f93243d64ab5a2c18e4a380e465a7819aaa52acafa6",
  "node_modules/node-addon-require-builtin-win32-x64-msvc/prebuilt/win32-x64-msvc-napi-v9.node": "bc1d30f19a881e9fe0011edb70605c345880a6b5fa3545468508ecc504077797",
  "node_modules/node-pty/prebuilds/win32-arm64/conpty.node": "01dcab087b164e102f8ba12bf74ae1c95eaed5d8cf0558bb7e12410f84ee9e4b",
  "node_modules/node-pty/prebuilds/win32-arm64/conpty_console_list.node": "f65870ea0333ce5cfac61248b918b1ae66750d2e4d7e72c10ddcb265a5541571",
  "node_modules/node-pty/prebuilds/win32-x64/conpty.node": "1d2c5efb88839f78174cc1d85857fb8be139dc8c154859ce6330c94c89eaf27a",
  "node_modules/node-pty/prebuilds/win32-x64/conpty_console_list.node": "f5ad2f5c369d78a4300376ef4b700d5c8853eeb19ecab1c288ac3f7c697a8a21",
  "node_modules/pnpm/dist/reflink.win32-arm64-msvc-Q6BARPPB.node": "432693a08c865032c7dac9608fb05ee06c2f1ef7093e98590fd02eda01c01ddb",
  "node_modules/pnpm/dist/reflink.win32-x64-msvc-J2TZHRQI.node": "f30a73c2afaf6140a73fd8b92b1c084b600e6f7cdb71802bfe5c676019850037",
  "node_modules/pnpm/dist/vendor/fastlist-0.3.0-x64.exe": "bdc1c4c26cf47032f2247ed772f71313a8759b4d618d6b10b088f13d09a9b1f0",
  "node_modules/pnpm/dist/vendor/fastlist-0.3.0-x86.exe": "ebf4f849756d79885e0054821414700cbff741469c79bba60ce8036cf18298bb",
  "node_modules/sherpa-onnx-win-x64/onnxruntime.dll": "779af99b8e74b27e5f24f1d894b963ef41e68029830b44604e07363c8216d5fb",
  "node_modules/sherpa-onnx-win-x64/onnxruntime_providers_shared.dll": "76f9f9b46474da3b0de967dd8e2f5e574af116dd5dd34a71d7145a5460849017",
  "node_modules/sherpa-onnx-win-x64/sherpa-onnx-c-api.dll": "2cdb47a5a5861d5f89eed3d042c73e6d00074205690d9615e0d2e6e347dc5dbf",
  "node_modules/sherpa-onnx-win-x64/sherpa-onnx-cxx-api.dll": "07b99e9b0e9841452e11dffbfa4caf7d404453cf6730779612870782855f7dc9",
  "node_modules/sherpa-onnx-win-x64/sherpa-onnx.node": "dceff07eac0112f0a90df47448e45ce83e608c9ab5c079dd7da5b3a36c50b011"
}))],
]);
