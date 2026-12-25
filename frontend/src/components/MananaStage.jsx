import { getMananaStatus } from "../api.js";
import PlannedStage from "./PlannedStage.jsx";

export default function MananaStage({ onActivity }) {
  return (
    <PlannedStage
      onActivity={onActivity}
      requestStatus={getMananaStatus}
      stage="manana"
    />
  );
}
