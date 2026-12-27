import { createApp } from "vue";
import "@grundtone/vue/css";
import { GT_ICON_REGISTRY_KEY } from "@grundtone/vue";
import { pixelIconRegistry } from "@grundtone/icons";
import App from "./App.vue";
import "./styles/app.scss";
import "katex/dist/katex.min.css";
import "./styles/markdown-content.scss";
import "./styles/vitepress-content.css";
import "vitepress-plugin-color-preview/style.css";
import "./styles/color-swatches.css";
import "./styles/print.scss";
import { installI18n } from "./i18n";

const app = createApp(App);
app.provide(GT_ICON_REGISTRY_KEY, pixelIconRegistry);
installI18n(app);
app.mount("#app");
