import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Eye, History as HistoryIcon, RotateCw } from "lucide-react";
import { AppLayout } from "../../components/layout/AppLayout";
import { GlassCard } from "../../components/ui/GlassCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { downloadModelFile, fetchHistory, resolveBackendUrl } from "../../lib/api";
import type { HistoryItem } from "../../types";

export const HistoryPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<"all" | "completed" | "processing" | "failed">("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory(user?.id)
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [user?.id]);

  const filtered = items.filter((item) =>
    statusFilter === "all" ? true : item.status === statusFilter
  );

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <StatusBadge tone="coral">Pipeline Audit Log</StatusBadge>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink dark:text-pearl mt-1">
              Generation History
            </h1>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["all", "completed", "processing", "failed"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
                  statusFilter === st
                    ? "bg-coral text-pearl shadow-coral"
                    : "glass-panel text-ink/75 dark:text-pearl/75 hover:text-coral"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <GlassCard hoverable={false} className="p-5 overflow-x-auto">
          {loading ? (
            <p className="text-sm text-ink/60 dark:text-pearl/60">Loading history...</p>
          ) : filtered.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <HistoryIcon className="w-8 h-8 text-coral mx-auto" />
              <p className="text-sm font-bold text-ink dark:text-pearl">
                No matching generation attempts recorded
              </p>
              <p className="text-xs text-ink/60 dark:text-pearl/60">
                Completed, processing, and failed attempts are all preserved here.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-ink/10 dark:border-pearl/10 text-ink/60 dark:text-pearl/60">
                  <th className="py-3 px-3 font-semibold">Input & Project</th>
                  <th className="py-3 px-3 font-semibold">Date</th>
                  <th className="py-3 px-3 font-semibold">Engine</th>
                  <th className="py-3 px-3 font-semibold">Duration</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  <th className="py-3 px-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/8 dark:divide-pearl/10">
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-3">
                        {item.input_image_url ? (
                          <img
                            src={resolveBackendUrl(item.input_image_url)}
                            alt={item.title}
                            className="w-10 h-10 rounded-xl object-contain bg-pearl-200/70 dark:bg-ink-800/70 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-pearl-200/70 dark:bg-ink-800/70 shrink-0" />
                        )}
                        <div>
                          <p className="font-semibold text-ink dark:text-pearl">{item.title}</p>
                          {item.error_message ? (
                            <p className="text-[11px] text-coral max-w-xs truncate" title={item.error_message}>
                              {item.error_message}
                            </p>
                          ) : (
                            <p className="text-[11px] text-ink/55 dark:text-pearl/55">
                              {item.vertex_count.toLocaleString()} verts / {item.face_count.toLocaleString()} faces
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-ink/70 dark:text-pearl/70">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-ink/75 dark:text-pearl/75">
                      {item.engine_executed}
                    </td>
                    <td className="py-3 px-3 text-ink/75 dark:text-pearl/75">
                      {item.duration_ms > 0 ? `${(item.duration_ms / 1000).toFixed(2)}s` : "—"}
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge tone={item.status === "completed" ? "coral" : "neutral"}>
                        {item.status}
                      </StatusBadge>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {item.status === "completed" && (
                          <>
                            <button
                              type="button"
                              onClick={() => navigate(`/app/studio?job_id=${item.job_id}`)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-ink/12 dark:border-pearl/15 text-ink dark:text-pearl hover:border-coral font-semibold"
                            >
                              <Eye className="w-3 h-3" /> View
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void downloadModelFile(
                                  `/api/models/${item.job_id}/export/glb`,
                                  `depthforge-${item.job_id}.glb`
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-ink text-pearl dark:bg-pearl dark:text-ink font-semibold hover:bg-coral hover:text-pearl transition-colors"
                            >
                              <Download className="w-3 h-3" /> GLB
                            </button>
                          </>
                        )}
                        {item.input_image_url && (
                          <button
                            type="button"
                            onClick={() => navigate(`/app/studio?retry_job_id=${item.job_id}`)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-coral/35 text-coral hover:bg-coral hover:text-pearl font-semibold transition-colors"
                          >
                            <RotateCw className="w-3 h-3" /> Retry
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </GlassCard>
      </div>
    </AppLayout>
  );
};
