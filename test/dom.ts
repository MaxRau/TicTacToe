import { GlobalRegistrator } from "@happy-dom/global-registrator";

// Import this first in tests that need a page. Test files run in isolation, so
// other tests stay free of browser globals.
GlobalRegistrator.register();
