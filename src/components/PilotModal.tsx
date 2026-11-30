import * as React from "react";
import { Modal } from "@/src/components/ui/dialog";
import { PilotRequestForm } from "@/src/components/PilotRequestForm";

interface PilotModalProps {
  open: boolean;
  onClose: () => void;
  presetApp?: string;
}

export function PilotModal({ open, onClose, presetApp }: PilotModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Request an Enterprise Pilot or API Access"
      description="Deploy WurieModels, Token Factory, or vertical apps in sovereign cloud or air-gapped on-premise."
    >
      <PilotRequestForm defaultFocus={presetApp} />
    </Modal>
  );
}
