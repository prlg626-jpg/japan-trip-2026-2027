import { useState } from "react";
import { QrCode, Trash2, Upload, X } from "lucide-react";
import { readFileAsDataUrl, type QrPass } from "../utils/qrVault";

export function QrZoomModal({ pass, onClose }: { pass: QrPass | null; onClose: () => void }) {
  if (!pass) return null;
  return (
    <div className="qrZoomOverlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="qrZoomCard" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="qrZoomClose" onClick={onClose} aria-label="Cerrar QR">
          <X size={22} />
        </button>
        <h4>{pass.label}</h4>
        {pass.subtitle ? <p className="qrZoomSub">{pass.subtitle}</p> : null}
        <img src={pass.dataUrl} alt={pass.label} className="qrZoomImg" />
        {pass.code ? (
          <p className="qrZoomCode">
            Código: <strong>{pass.code}</strong>
          </p>
        ) : null}
        <small>Toca fuera o la X para cerrar. Sube el brillo si el lector tarda en leer.</small>
      </div>
    </div>
  );
}

export function QrSection({
  activityId,
  activityTitle,
  passes,
  onAdd,
  onDelete,
  onZoom,
}: {
  activityId: string;
  activityTitle: string;
  passes: QrPass[];
  onAdd: (pass: QrPass) => void;
  onDelete: (id: string) => void;
  onZoom: (pass: QrPass) => void;
}) {
  const [uploading, setUploading] = useState(false);

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const cleanName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
      onAdd({
        id: `qr-${activityId}-${Date.now()}`,
        activityId,
        label: cleanName || `QR · ${activityTitle}`,
        dataUrl,
        createdAt: new Date().toISOString(),
      });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="qrSection">
      <div className="qrSectionHeader">
        <strong>
          <QrCode size={14} /> Códigos QR {passes.length ? `(${passes.length})` : ""}
        </strong>
        <label className="chipButton qrUploadBtn">
          <Upload size={13} />
          {uploading ? "Cargando…" : "Adjuntar QR"}
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleFile(file);
              event.currentTarget.value = "";
            }}
          />
        </label>
      </div>
      {passes.length ? (
        <div className="qrGrid">
          {passes.map((pass) => (
            <article className="qrThumbCard" key={pass.id}>
              <button
                type="button"
                className="qrThumbButton"
                onClick={() => onZoom(pass)}
                aria-label={`Ampliar ${pass.label}`}
              >
                <img src={pass.dataUrl} alt={pass.label} />
              </button>
              <div className="qrThumbMeta">
                <strong>{pass.label}</strong>
                {pass.subtitle ? <small>{pass.subtitle}</small> : null}
                {pass.code ? <small>Código: {pass.code}</small> : null}
                <div className="qrThumbActions">
                  <button type="button" className="chipButton" onClick={() => onZoom(pass)}>
                    Ampliar
                  </button>
                  <button
                    type="button"
                    className="chipButton qrDeleteBtn"
                    onClick={() => {
                      if (window.confirm(`¿Eliminar el QR "${pass.label}" de este dispositivo?`)) {
                        onDelete(pass.id);
                      }
                    }}
                    aria-label="Eliminar QR"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="qrEmptyText">
          Sin QR guardado aquí (se almacenan solo en este celular, nunca en GitHub).
        </p>
      )}
    </div>
  );
}
