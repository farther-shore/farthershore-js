// Types owned by the mounted `<FartherShoreRoot>` layer.
//
// `FsAuth` lived in components/auth.tsx, which forced its hooks to ship from
// `./components` — a subpath whose purpose is rendered UI. Holding the type
// here lets the auth HOOKS live in `/react` with every other data binding
// while the PROVIDER stays in `/components`, where it belongs (it renders
// chrome: splash, crash view, branding).
export {};
