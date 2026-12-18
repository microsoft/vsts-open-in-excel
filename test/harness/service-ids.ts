// Service ids copied from azure-devops-extension-api (an AMD package that can't be loaded
// outside the webpack/AMD environment); tests alias the package to this module.
export const CommonServiceIds = {
    GlobalMessagesService: "ms.vss-tfs-web.tfs-global-messages-service",
    HostNavigationService: "ms.vss-features.host-navigation-service",
    HostPageLayoutService: "ms.vss-features.host-page-layout-service",
    LocationService: "ms.vss-features.location-service",
    ProjectPageService: "ms.vss-tfs-web.tfs-page-data-service"
};
