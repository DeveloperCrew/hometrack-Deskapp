import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { BRAND_FILES } from "@/services/settings.service";
import { ImagePicker } from "../ImagePicker";
import type { SectionProps } from "../../types";
import styles from "./Sections.module.css";

export function BrandSection({ draft, setFirstPage }: SectionProps) {
  const toast = useToast();
  const f = draft.firstPage;
  const error = (m: string) => toast(m, "error");
  return (
    <>
      <p className={styles.note}>Images are shrunk automatically and kept in this browser. “Use default” goes back to the files in public/brand.</p>
      <div className={styles.brandGrid}>
        <Card title="Logo">
          <ImagePicker label="Company logo" hint="Top of every quotation and invoice. A wide PNG with a clear background works best." value={f.logo} fallback={BRAND_FILES.logo} maxWidth={700} onChange={(v) => setFirstPage({ logo: v })} onError={error} />
        </Card>
        <Card title="Signature">
          <ImagePicker label="Signature" hint="Printed above the signatory name. PNG with a clear background." value={f.signature} fallback={BRAND_FILES.signature} maxWidth={600} onChange={(v) => setFirstPage({ signature: v })} onError={error} />
        </Card>
        <Card title="Client logos">
          <ImagePicker label="Client logos strip" hint="One wide image with all client logos. Shown at the bottom of the first page." value={f.clientsImage} fallback={BRAND_FILES.clientsImage} maxWidth={1600} onChange={(v) => setFirstPage({ clientsImage: v })} onError={error} />
        </Card>
      </div>
    </>
  );
}
