import { useState, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useListConversations, getListConversationsQueryKey } from "@workspace/api-client-react";
import { Send, Bot, User, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function ChatPanel({ documentId }: { documentId: number }) {
  const { data: messages = [], isLoading } = useListConversations(documentId);
  const [question, setQuestion] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedText, setStreamedText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamedText]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || isStreaming) return;

    const currentQ = question;
    setQuestion("");
    setIsStreaming(true);
    setStreamedText("");

    // Optimistically add user message (handled largely by stream or just UI if we wanted)
    // Actually we'll wait for the stream response to finish, but we want to show streaming.
    // The endpoint provides an SSE stream.

    try {
      const res = await fetch(`/api/documents/${documentId}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: currentQ }),
      });

      if (!res.ok) throw new Error("Failed to ask question");
      if (!res.body) throw new Error("No response body");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let text = "";

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n");
          
          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6);
              if (data === "[DONE]") {
                done = true;
                break;
              }
              text += data;
              setStreamedText(text);
            }
          }
        }
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsStreaming(false);
      setStreamedText("");
      queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey(documentId) });
    }
  };

  return (
    <div className="flex flex-col h-full bg-muted/20 border-l border-border rounded-xl md:rounded-l-none overflow-hidden shadow-sm">
      <div className="p-4 border-b border-border bg-card/50">
        <h3 className="font-semibold text-lg tracking-tight">AI Assistant</h3>
        <p className="text-xs text-muted-foreground">Ask questions about this document</p>
      </div>
      
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-6">
          {messages.length === 0 && !isStreaming && (
            <div className="text-center p-6 text-muted-foreground flex flex-col items-center justify-center h-full">
              <Bot className="h-12 w-12 text-muted-foreground/30 mb-3" />
              <p className="text-sm">No questions asked yet.</p>
              <p className="text-xs mt-1">Try asking "What is the largest charge?"</p>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
              <Avatar className={`h-8 w-8 ${msg.role === "assistant" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                <AvatarFallback>{msg.role === "assistant" ? <Bot size={16} /> : <User size={16} />}</AvatarFallback>
              </Avatar>
              <div className={`rounded-xl px-4 py-2 max-w-[85%] ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-card border shadow-sm text-card-foreground"}`}>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>
          ))}

          {isStreaming && (
            <div className="flex gap-3 flex-row">
              <Avatar className="h-8 w-8 bg-primary text-primary-foreground">
                <AvatarFallback><Bot size={16} /></AvatarFallback>
              </Avatar>
              <div className="rounded-xl px-4 py-2 max-w-[85%] bg-card border shadow-sm text-card-foreground">
                {streamedText ? (
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{streamedText}<span className="inline-block w-1 h-4 bg-primary/50 ml-1 animate-pulse" /></p>
                ) : (
                  <div className="flex items-center h-5">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 bg-card/50 border-t border-border">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input 
            value={question} 
            onChange={(e) => setQuestion(e.target.value)} 
            placeholder="Ask about this document..." 
            className="flex-1 bg-background"
            disabled={isStreaming}
          />
          <Button type="submit" disabled={!question.trim() || isStreaming} size="icon">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
