# Attribution

dsh-purge Community is an independently maintained fork of **dsh-purge**, original author **小杨 / YuJunZhiXue**:
https://github.com/YuJunZhiXue/dsh-purge

Original copyright and MIT license remain in LICENSE. The repository preserves upstream history and source attribution. Upstream README text is retained under docs/upstream. This fork is free and not offered for paid resale; it is not endorsed by or an official release of the upstream author.

The native settings UI was derived from the original 1.1.71 client and subsequently separated and integrated into this community distribution. Existing third-party notices under docs/redteam-upstream-LICENSE and docs/redteam-upstream-DISCLOSURE remain applicable to their respective material.

Community contributors and their contributions are recorded in [CONTRIBUTORS.md](CONTRIBUTORS.md).

The test fixture `test/fixtures/agent-loop-022-native.json` contains method bodies from DeepSeek Harness `@deepseek-ai/dsh-agent-loop` 0.2.2-rc.1. Its original MIT license is preserved in `test/fixtures/agent-loop-022-LICENSE`. These methods are used only for isolated contract tests.


## Bundled third-party LiangShen package

The optional LiangShen integration redistributes the unmodified npm archive
`@linxin666/dsh-liangshen@0.4.35` at `vendor/dsh-liangshen-0.4.35.tgz`, licensed under
Apache-2.0. Its upstream LICENSE and NOTICE files are preserved inside the archive.
Source and attribution: https://github.com/zhu1090093659/dsh-web . dsh-purge does not
enable this preset by default and does not claim authorship of its code.
