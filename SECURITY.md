# Security

This repository is an experimental prototype, not a production-hardened service.

The local HTTP server does not implement authentication. Do not expose it directly to the public internet or use it for confidential data. The static Studio stores draft forms in browser localStorage; anyone with access to the same browser profile may be able to access them. Demo answers are not transmitted to a server.

If you discover a vulnerability, please use GitHub's private vulnerability reporting feature if available, or contact the maintainer privately before publishing sensitive details. Do not include real credentials, personal information or confidential form contents in public issues.

The separate deployed cloud plugin is not part of this repository.
