import * as __orig from "./opencode.mjs";
import { wrapPluginModule } from "./wrap-chrome-oauth.mjs";
const __wrapped = wrapPluginModule(__orig, { namespace: "qoder" });
export const QoderAuthPlugin = __wrapped["QoderAuthPlugin"];
export const QoderCNAuthPlugin = __wrapped["QoderCNAuthPlugin"];
export const QoderTeamAuthPlugin = __wrapped["QoderTeamAuthPlugin"];
export const QwenWorkAuthPlugin = __wrapped["QwenWorkAuthPlugin"];
export const QwenWorkEnterpriseAuthPlugin = __wrapped["QwenWorkEnterpriseAuthPlugin"];
export const QwenWorkIntlAuthPlugin = __wrapped["QwenWorkIntlAuthPlugin"];
