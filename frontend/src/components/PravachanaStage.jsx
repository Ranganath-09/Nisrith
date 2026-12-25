import { getPravachanaStatus } from "../api.js";
import PlannedStage from "./PlannedStage.jsx";

export default function PravachanaStage({ onActivity }) {
  return (
    <PlannedStage
      onActivity={onActivity}
      requestStatus={getPravachanaStatus}
      stage="pravachana"
    />
  );
}
