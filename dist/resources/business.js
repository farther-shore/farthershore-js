export function createBusinessResource(ensureBootstrap) {
    return {
        async get() {
            return (await ensureBootstrap()).business;
        },
        async resources() {
            return (await ensureBootstrap()).declaredResources;
        },
    };
}
