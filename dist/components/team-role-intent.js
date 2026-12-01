const openedIntent = Symbol("opened role action");
export function openRoleIntent(scope, role) {
    const display = Object.freeze({
        ...role,
        permissions: Object.freeze([...role.permissions]),
        ...("vocabulary" in role && role.vocabulary
            ? { vocabulary: Object.freeze([...role.vocabulary]) }
            : {}),
        ...("defaultPermissions" in role && role.defaultPermissions
            ? { defaultPermissions: Object.freeze([...role.defaultPermissions]) }
            : {}),
    });
    return Object.freeze({
        [openedIntent]: true,
        scope,
        roleKey: "key" in role ? role.key : role.roleKey,
        revision: "revision" in role ? role.revision : undefined,
        display,
    });
}
// Role writes require an opened intent; a live read model cannot satisfy it.
export function saveRoleIntent(fs, intent, result) {
    if (intent.scope === "product")
        return fs.rbac.roles.update(intent.roleKey, {
            name: result.name,
            permissions: result.fullAccess ? ["*"] : [...result.permissions].sort(),
        });
    return fs.team.roles.update(intent.roleKey, {
        expectedRevision: intent.revision,
        ...(intent.display.kind === "custom" && result.nameChanged
            ? { name: result.name }
            : {}),
        ...(result.permissionsChanged
            ? { permissions: [...result.permissions].sort() }
            : {}),
    });
}
export function deleteRoleIntent(fs, intent) {
    return intent.scope === "team"
        ? fs.team.roles.remove(intent.roleKey, {
            expectedRevision: intent.revision,
        })
        : fs.rbac.roles.remove(intent.roleKey);
}
