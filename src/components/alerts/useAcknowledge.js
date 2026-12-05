import { useCallback } from "react";
import Swal from "sweetalert2";

import { useAlertsStore } from "../../store/alertsStore";
import getErrorMessage from "../../utils/getErrorMessage";

const toast = (icon, title) =>
  Swal.fire({
    toast: true,
    position: "top-end",
    icon,
    title,
    showConfirmButton: false,
    timer: icon === "error" ? 4000 : 2500,
  });

// Asks for confirmation, then sends the acknowledge request (Doctor / Nurse
// pages only). The alert is shown as acknowledged only after the refreshed
// list from the server says so.
export const useAcknowledge = () => {
  const acknowledge = useAlertsStore((state) => state.acknowledge);

  return useCallback(
    async (alert) => {
      const { isConfirmed } = await Swal.fire({
        title: "Acknowledge this alert?",
        text: `${alert.patientName ?? "Patient"} · ${alert.severity ?? "Alert"}. This records that you have seen it.`,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Acknowledge",
      });

      if (!isConfirmed) return;

      const result = await acknowledge(alert.id);

      if (result.error) toast("error", getErrorMessage(result.error));
      else toast("success", "Alert acknowledged");
    },
    [acknowledge],
  );
};
