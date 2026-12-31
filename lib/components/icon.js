"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShieldIcon = ShieldIcon;
const mailspring_exports_1 = require("mailspring-exports");
/** Shield with a cross, in the style of Mailspring's own icons (24px grid, 1.7 stroke). */
function ShieldIcon() {
    return (mailspring_exports_1.React.createElement("svg", { className: "tracker-blocker-icon", width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
        mailspring_exports_1.React.createElement("path", { d: "M12 3l7.5 2.8v5.4c0 4.6-3 7.9-7.5 9.8-4.5-1.9-7.5-5.2-7.5-9.8V5.8z" }),
        mailspring_exports_1.React.createElement("path", { d: "M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6" })));
}
