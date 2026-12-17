export function createBusinessResource(ensureBootstrap) {
    return {
        async get(options) {
            return (await ensureBootstrap(options)).business;
        },
        async resources(options) {
            return (await ensureBootstrap(options)).declaredResources;
        },
    };
}
