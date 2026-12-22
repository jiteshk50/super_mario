#!/bin/bash
set -e

if type update-alternatives >/dev/null 2>&1; then
    # Remove previous link if it doesn't use update-alternatives
    if [ -L '/usr/bin/${executable}' ] && [ -e '/usr/bin/${executable}' ] && [ "$(readlink '/usr/bin/${executable}')" != '/etc/alternatives/${executable}' ]; then
        rm -f '/usr/bin/${executable}'
    fi
    # Clean up legacy alternative pointing to the old spaced install directory
    update-alternatives --remove '${executable}' '/opt/Super Mario Bros/${executable}' 2>/dev/null || true
    update-alternatives --install '/usr/bin/${executable}' '${executable}' '/opt/${sanitizedProductName}/${executable}' 100 || ln -sf '/opt/${sanitizedProductName}/${executable}' '/usr/bin/${executable}'
else
    ln -sf '/opt/${sanitizedProductName}/${executable}' '/usr/bin/${executable}'
fi

# Always configure SUID chrome-sandbox ownership and permissions so the Chromium
# sandbox stays enabled on Ubuntu 24.04+/26.04 where unprivileged userns is
# restricted by AppArmor (testing `unshare --user true` as root is a false positive).
if [ -f '/opt/${sanitizedProductName}/chrome-sandbox' ]; then
    chown root:root '/opt/${sanitizedProductName}/chrome-sandbox'
    chmod 4755 '/opt/${sanitizedProductName}/chrome-sandbox'
fi

if hash update-mime-database 2>/dev/null; then
    update-mime-database /usr/share/mime || true
fi

if hash update-desktop-database 2>/dev/null; then
    update-desktop-database /usr/share/applications || true
fi
