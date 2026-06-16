import { useState } from "react";
import { useListDocuments } from "@workspace/api-client-react";
import { DocumentUploader } from "@/components/document-uploader";
import { DocumentViewer } from "@/components/document-viewer";
import { ChatPanel } from "@/components/chat-panel";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function Workspace() {
  const { data: documents = [], isLoading } = useListDocuments();
  const [selectedDocId, setSelectedDocId] = useState<number | null>(null);

  // Auto-select latest document if none selected
  if (!selectedDocId && documents.length > 0 && !isLoading) {
    setSelectedDocId(documents[0].id);
  }

  const hasDocuments = documents.length > 0;
  const isUploadMode = selectedDocId === null;

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="border-b border-border px-6 py-4 flex items-center justify-between bg-card">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">Workspace</h1>
          <p className="text-sm text-muted-foreground hidden sm:block">Analyze and query financial documents.</p>
        </div>
        
        {hasDocuments && (
          <div className="flex items-center gap-4">
            <Select 
              value={selectedDocId ? String(selectedDocId) : undefined} 
              onValueChange={(val) => setSelectedDocId(Number(val))}
            >
              <SelectTrigger className="w-[240px] bg-background">
                <SelectValue placeholder="Select a document" />
              </SelectTrigger>
              <SelectContent>
                {documents.map(doc => (
                  <SelectItem key={doc.id} value={String(doc.id)}>
                    {doc.filename}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => setSelectedDocId(null)}>
              <Plus className="h-4 w-4 mr-2" />
              New Upload
            </Button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-hidden">
        {isUploadMode ? (
          <div className="h-full flex items-center justify-center p-6 bg-muted/10">
            <div className="max-w-xl w-full">
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold tracking-tight mb-2">Upload a Document</h2>
                <p className="text-muted-foreground">Upload an invoice, receipt, or expense report to extract structured data and chat with it.</p>
              </div>
              <DocumentUploader onUploadComplete={(id) => setSelectedDocId(id)} />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 h-full overflow-hidden">
            <div className="col-span-1 md:col-span-2 p-6 overflow-y-auto bg-muted/10">
              {selectedDocId && <DocumentViewer documentId={selectedDocId} />}
            </div>
            <div className="col-span-1 border-t md:border-t-0 md:border-l border-border bg-card">
              {selectedDocId && <ChatPanel documentId={selectedDocId} />}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
