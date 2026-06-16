import { useGetDocument } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function DocumentViewer({ documentId }: { documentId: number }) {
  const { data: doc, isLoading } = useGetDocument(documentId);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-1/3" />
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-1/4 mb-2" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!doc) {
    return <div className="p-8 text-center text-muted-foreground">Document not found</div>;
  }

  let lineItems = [];
  try {
    if (doc.lineItems) {
      lineItems = JSON.parse(doc.lineItems);
    }
  } catch (e) {
    // Ignore parse error
  }

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{doc.filename}</h2>
          <p className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
            Uploaded {format(new Date(doc.createdAt), "MMM d, yyyy h:mm a")}
            <Badge variant="outline" className="capitalize">{doc.documentType}</Badge>
            <Badge variant={doc.status === "analyzed" ? "default" : doc.status === "error" ? "destructive" : "secondary"}>
              {doc.status}
            </Badge>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card className="bg-muted/30">
          <CardHeader className="py-4">
            <CardDescription>Vendor</CardDescription>
            <CardTitle className="text-xl">{doc.vendorName || "Unknown Vendor"}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="bg-muted/30">
          <CardHeader className="py-4">
            <CardDescription>Total Amount</CardDescription>
            <CardTitle className="text-xl text-emerald-600 dark:text-emerald-400">
              {doc.totalAmount ? `$${doc.totalAmount}` : "Pending"}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="bg-muted/30">
          <CardHeader className="py-4">
            <CardDescription>Billing Date</CardDescription>
            <CardTitle className="text-xl">{doc.billingDate || "Unknown Date"}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="bg-muted/30">
          <CardHeader className="py-4">
            <CardDescription>Tax / Subtotal</CardDescription>
            <CardTitle className="text-xl">
              {doc.taxAmount ? `$${doc.taxAmount}` : "—"} / {doc.subtotal ? `$${doc.subtotal}` : "—"}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {lineItems.length > 0 && (
        <Card className="flex-1 flex flex-col min-h-0">
          <CardHeader className="py-4 border-b">
            <CardTitle className="text-lg">Line Items</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-auto flex-1">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 sticky top-0">
                <tr>
                  <th className="px-4 py-3 font-medium">Description</th>
                  <th className="px-4 py-3 font-medium text-right">Quantity</th>
                  <th className="px-4 py-3 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {lineItems.map((item: any, i: number) => (
                  <tr key={i} className="hover:bg-muted/30">
                    <td className="px-4 py-3">{item.description}</td>
                    <td className="px-4 py-3 text-right text-muted-foreground">{item.quantity || 1}</td>
                    <td className="px-4 py-3 text-right font-medium">{item.amount ? `$${item.amount}` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {doc.imageUrl && (
        <Card>
          <CardHeader className="py-4">
            <CardTitle className="text-lg">Original Document</CardTitle>
          </CardHeader>
          <CardContent>
            <img src={doc.imageUrl} alt="Document" className="w-full rounded-md border" />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
