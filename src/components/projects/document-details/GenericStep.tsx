import { CheckCircle, Loader2, AlertCircle, Clock } from "lucide-react";

interface GenericStepProps {
  stepName: string;
  description: string;
  status: "completed" | "processing" | "failed" | "pending";
  errorMessage?: string;
  progress?: {
    phase?: string;
    processed_chunks?: number;
    total_chunks?: number;
    current_batch?: number;
    total_batches?: number;
    device?: string;
  };
}

export function GenericStep({
  stepName,
  description,
  status,
  errorMessage,
  progress,
}: GenericStepProps) {
  const getIcon = () => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-16 h-16 text-green-400" />;
      case "processing":
        return <Loader2 className="w-16 h-16 animate-spin text-blue-400" />;
      case "failed":
        return <AlertCircle className="w-16 h-16 text-red-400" />;
      default:
        return <Clock className="w-16 h-16 text-gray-500" />;
    }
  };

  const getStatusDisplay = () => {
    switch (status) {
      case "processing":
        const processed = progress?.processed_chunks ?? 0;
        const total = progress?.total_chunks ?? 0;
        const percentage =
          total > 0 ? Math.min(100, Math.round((processed / total) * 100)) : 0;
        return (
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
            <div className="flex items-center justify-center gap-3">
              <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
              <span className="text-blue-300 font-medium">Processing...</span>
            </div>
            {total > 0 && (
              <div className="mt-4 text-left">
                <div className="flex justify-between text-xs text-gray-400 mb-2">
                  <span>
                    {progress?.phase === "storage"
                      ? "Storing vectors"
                      : "Generating embeddings"}
                  </span>
                  <span>
                    {processed}/{total} ({percentage}%)
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-gray-800">
                  <div
                    className="h-full rounded-full bg-blue-400 transition-all"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <div className="mt-2 text-xs text-gray-500">
                  Batch {progress?.current_batch ?? 0}/
                  {progress?.total_batches ?? 0}
                  {progress?.device ? ` • ${progress.device}` : ""}
                </div>
              </div>
            )}
          </div>
        );
      case "completed":
        return (
          <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4">
            <div className="flex items-center justify-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-400" />
              <span className="text-green-300 font-medium">
                Step completed successfully
              </span>
            </div>
          </div>
        );
      case "failed":
        return (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
            <div className="flex items-center justify-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-400" />
              <span className="text-red-300 font-medium">
                Processing failed at this step
              </span>
            </div>
            {errorMessage && (
              <p className="mt-3 break-words text-left text-sm text-red-200/80">
                {errorMessage}
              </p>
            )}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="p-8">
      <div className="max-w-2xl mx-auto text-center">
        <div className="w-16 h-16 mx-auto mb-6 bg-blue-500/10 border border-blue-500/20 rounded-2xl flex items-center justify-center">
          {getIcon()}
        </div>
        <h3 className="text-xl font-medium text-gray-100 mb-2">{stepName}</h3>
        <p className="text-gray-400 mb-6">{description}</p>
        {getStatusDisplay()}
      </div>
    </div>
  );
}
