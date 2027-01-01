// Only reviewed official Windows x64 builds. Offsets identify the embedded 7z
// payload, never a command to run the installer. Tree hashes include every
// relative name, size and byte in resources/runtime (see runtimeTreeDigest).
export const windowsRuntimes = new Map([
  ["0.2.1-rc.2", {
    channel: "", size: 289385456, offset: 863248, length: 288227290,
    installer: "72e4a8579f11b5428dd0a1506532777924adba7ecaacc710a7e429085796537f",
    metadata: "232e686e33d0fdaab96dd3763ac6f0f0c4bd2c57b0eb8dcd81213279185a59a4",
    tree: "d00b1fc2caf05c68e280e82cca2785cbf6a34e1e56b18f059319a5c00b344511",
  }],
  ["0.2.2-rc.5", {
    channel: "stable/", size: 299594368, offset: 881587, length: 298408997,
    installer: "6482e4cab56c389c9dfa643a8e1dbc8c051d8e73944c6fca4a649234de4a5a2d",
    metadata: "67eb75d68a29871e04e245346351e89224c86d0d0d5298984f9a9de519c074f6",
    tree: "34d87941a3d37f1e2a89acb0070d0fc9bdd737486f9da754808c4316dd98a9a1",
  }],
  ["0.3.0-rc.1", {
    channel: "stable/", size: 311474648, offset: 889407, length: 310260044,
    installer: "e0e8f12f07121ea5205a31ae396bb527f26d1f6792480dcdaca32029b766ff14",
    metadata: "3394b4d8151456cd4cf60aa273cc0d24557ad8891fe18d71bec6abff9d400eeb",
    tree: "b4943266c08634b84f6e8f4f5732bdea96146b0fc882a6bc5ab479d3dd2c87f7",
  }],
  ["0.3.0-rc.2", {
    channel: "stable/", size: 312603688, offset: 889416, length: 311389140,
    installer: "4fe6938d392f2620ef1b80542ddbff8ad6a23893356a255e5ef1e495cb7b2dd9",
    metadata: "585d15ea23be02008b74f77f560115cd35370eaaaa442da54ebba440335ee4c7",
    tree: "65e58881861d1f79eacc5c1cc521b0efc6ba7548bbd7da81192683e977f6b365",
  }],
  // Both signed installers contain byte-identical runtime trees.
  ["0.3.0-rc.3", {
    channel: "stable/", size: 312768240, offset: 889416, length: 311553694,
    installer: "c1aa5be8febe858da8ced39e400efe841e3b07e3db2d8858b8b181b5f2a10593",
    alternateInstallers: [{
      size: 312768616, offset: 889418, length: 311554070,
      installer: "7ca398a0e248723ef391f0ec2ea3030136d3db05c0c7bf575c65bda9d411ded7",
    }],
    metadata: "c64437859bdb17d3a4e350766187b0a95d0874d300ed7fa0f95eaba8be2d9fe1",
    tree: "94be9bd440cc0b64688c40c90736a327d74dc8584fd2c289542f748e90860cc8",
  }],
  // Both signed installers contain byte-identical runtime trees.
  ["0.3.0-rc.4", {
    channel: "stable/", size: 312770288, offset: 889411, length: 311555659,
    installer: "3fecf421897df50603e2a559ca900212b5274d629ab2621dba8c64478a5d2e0f",
    alternateInstallers: [{
      size: 312770552, offset: 889408, length: 311556002,
      installer: "71941dd603e11efc927ddab04c3fd0221c76df6cd823f207bd99bbfd7b7f1ab4",
    }],
    metadata: "3613f7eeeab24a25ebc4849639e5227a625d7b911cbc17d73405ebdec51e1d84",
    tree: "abbf4f8fc2fe108924992e6784da11c402e1b04240798f42d371b3701ba75a07",
  }],
  ["0.3.0-rc.5", {
    channel: "stable/", size: 312752944, offset: 889418, length: 311538341,
    installer: "1120cc9f3b0f3e115605cce5405c8786edacf31c406aa578e9baac1e51c0b83e",
    metadata: "8f6b7e865db05ddc79a1a3f8245fc70b586075622ae23811b7de185315066861",
    tree: "6fa8699e075efe9653e751cdbdfbed5cc4632f80aea19782bde7c4bc606c46a4",
  }],
  ["0.4.0-alpha.1", {
    channel: "develop/", size: 313015320, offset: 889421, length: 311800665,
    installer: "22f5e2bba7cfb66138c731dcbe562c17058a3f6a91b8bfa5953fb06479e8d06d",
    metadata: "848bcd7cbadf4fa542a9d6f404d9e001d8f1e1c355e9234d4e4b3a4f77fd2d8b",
    tree: "01e562774914e63c2e20de2f9a71807d04cf9c5243c7c041d8b8f1a79cc8517b",
  }],
  // Stable and develop have different signed installers but the same runtime.
  ["0.4.0-rc.1", {
    channel: "stable/", size: 313304568, offset: 889412, length: 312089931,
    installer: "7c958eaca7f116af43b3a22cfefa0f432dbddcbb7db39c7ac277cfe906792a24",
    alternateInstallers: [{
      size: 313303952, offset: 889418, length: 312089369,
      installer: "f9682a2da3a90a5eede3e4e28b9ab7324a2ef036e4bca428c0d9e9863a678a9b",
    }],
    metadata: "9870a9bed737b5e0e5660404428e952c38ee98594acdea66da55d68a54c48abf",
    tree: "5a1d8df63076ad9a44d626b822aadc70158ed1f37be96e7f17119a0acc4fcb36",
  }],
  ["0.4.0-rc.2", {
    channel: "stable/", size: 313306880, offset: 889370, length: 312092345,
    installer: "59ef176c0375c5527088efef75194fc6426e96b679c2b5e5ed1639406bdd9065",
    metadata: "211a2812c723e499df6fe6ada81dde2d173160c7bc244e2e1d30d96257fe0c11",
    tree: "fbaa15926b3b1ed83a4e26336017d8d11e62557dc3631bd65728733ebd70457b",
  }],
  ["0.4.1-alpha.1", {
    channel: "develop/", size: 313638304, offset: 889406, length: 312423685,
    installer: "2edc076601cde46588ee3ddee66a95a4ffee922c6024e30209a08cfb4434fc61",
    metadata: "aec977844058593c638c1297a8fe59e0b548a063992e94bfea557f9a6b21f980",
    tree: "9e07b688fead86245e406d7b7211946a8c45e1063c55b165fabfa7a77e5de4cf",
  }],
  ["0.4.1-alpha.2", {
    channel: "develop/", size: 313604000, offset: 889370, length: 312389374,
    installer: "8fc435dff2a23d0b5872171bf8d05ccd23e07bf6325e617ffe77b2915249b264",
    metadata: "92a420f44aa0c24fa2848a474d10d304d19aa28328ddd3d6d8e829088233909f",
    tree: "81d0b57367ab375d39841c73598cd2a4ba8d4184c77e691e4d82f326bc8651e5",
  }],
]);
