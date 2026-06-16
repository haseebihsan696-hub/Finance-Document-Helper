import { useGetAnalyticsSummary, useGetRecentActivity } from "@workspace/api-client-react";
import { format } from "date-fns";
import { BarChart3, UploadCloud, MessageSquare, FileText, FileSpreadsheet, Receipt, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Analytics() {
  const { data: summary, isLoading: isSummaryLoading } = useGetAnalyticsSummary();
  const { data: activity = [], isLoading: isActivityLoading } = useGetRecentActivity();

  const getIconForDocType = (type: string) => {
    switch (type) {
      case "invoice": return <FileText className="h-5 w-5 text-blue-500" />;
      case "receipt": return <Receipt className="h-5 w-5 text-emerald-500" />;
      case "expense_report": return <FileSpreadsheet className="h-5 w-5 text-amber-500" />;
      default: return <FileText className="h-5 w-5 text-muted-foreground" />;
    }
  };

  return (
    <div className="p-8 h-full flex flex-col max-w-7xl mx-auto w-full overflow-y-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Analytics Dashboard</h1>
        <p className="text-muted-foreground mt-1">Overview of system usage and data processing.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Documents</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isSummaryLoading ? <Skeleton className="h-8 w-20" /> : (
              <div className="text-3xl font-bold">{summary?.totalDocuments || 0}</div>
            )}
            <p className="text-xs text-muted-foreground mt-1">+{(summary?.recentUploads || 0)} this week</p>
          </CardContent>
        </Card>
        
        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">AI Questions</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isSummaryLoading ? <Skeleton className="h-8 w-20" /> : (
              <div className="text-3xl font-bold">{summary?.totalQuestions || 0}</div>
            )}
            <p className="text-xs text-muted-foreground mt-1">Answers generated</p>
          </CardContent>
        </Card>

        <Card className="bg-card lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Document Breakdown</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isSummaryLoading ? <Skeleton className="h-8 w-full mt-2" /> : (
              <div className="flex gap-4 mt-2">
                {Object.entries(summary?.documentsByType || {}).map(([type, count]) => (
                  <div key={type} className="flex items-center gap-2">
                    {getIconForDocType(type)}
                    <div>
                      <div className="text-lg font-semibold">{count as React.ReactNode}</div>
                      <div className="text-xs text-muted-foreground capitalize">{type.replace('_', ' ')}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex-1 min-h-0 bg-card rounded-xl border border-border shadow-sm flex flex-col">
        <div className="p-6 border-b border-border">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Clock className="h-5 w-5 text-muted-foreground" />
            Recent Activity
          </h2>
        </div>
        <div className="p-6 overflow-y-auto flex-1">
          <div className="space-y-6">
            {isActivityLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex gap-4">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              ))
            ) : activity.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No recent activity.</p>
            ) : (
              activity.map((item) => (
                <div key={item.id} className="flex gap-4 items-start relative before:absolute before:left-5 before:top-10 before:bottom-[-24px] before:w-[2px] last:before:hidden before:bg-border">
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 z-10 ${
                    item.type === 'upload' ? 'bg-primary/10 text-primary' : 'bg-secondary/50 text-foreground'
                  }`}>
                    {item.type === 'upload' ? <UploadCloud className="h-5 w-5" /> : <MessageSquare className="h-5 w-5" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{item.description}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {format(new Date(item.createdAt), "MMM d, yyyy 'at' h:mm a")}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
