// Auto-split UI translations for locale "zh"
import { Button, HStack } from "@chakra-ui/react";
import { TRANSLATION_ZH_STATIC } from "../translationZhStatic";

const dict = {
  ...TRANSLATION_ZH_STATIC,
  skill_tree_next_level_progress: "{percent}% 到等级 {level}",
  "passcode.instructions": (
    <div>
      输入订阅通行码以继续。
      <br />
      <br />
      <div>
        <b style={{ marginBottom: 6 }}>订阅可获得：</b>
        <ol style={{ marginTop: 12, marginLeft: 24 }}>
          <li style={{ marginBottom: 8 }}>访问多个 AI 教育应用。</li>
          <li style={{ marginBottom: 8 }}>个人支持。</li>
          <li style={{ marginBottom: 8 }}>
            持续更新的订阅内容，涵盖创业工程、商业和投资。
          </li>
          <li style={{ marginBottom: 8 }}>
            感谢你支持通过学习创造奖学金的使命。
          </li>
        </ol>
        <br />
        <HStack>
          <Button
            onMouseDown={() => {
              window.open(
                "https://subscribe.piyali.app/membership",
                "_blank",
              );
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                window.open(
                  "https://subscribe.piyali.app/membership",
                  "_blank",
                );
              }
            }}
            colorScheme="blue"
          >
            订阅
          </Button>
          <Button
            onMouseDown={() => {
              window.open(
                "https://www.patreon.com/posts/146522893?forSale=true",
                "_blank",
              );
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                window.open(
                  "https://www.patreon.com/posts/146522893?forSale=true",
                  "_blank",
                );
              }
            }}
          >
            一次性付款
          </Button>{" "}
        </HStack>
      </div>
    </div>
  ),
};

export default dict;
