import { useState, useRef, useEffect } from "react";
import { useListConversations, useCreateConversation, useGetConversationMessages, getListConversationsQueryKey, getGetConversationMessagesQueryKey } from "@workspace/api-client-react";
import { useUser } from "@clerk/react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageSquare, Plus, Send, Bot, User as UserIcon, Loader2, Sparkles } from "lucide-react";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";

export default function Assistant() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  
  const { data: conversations, isLoading: convsLoading } = useListConversations({ userId: user?.id }, {
    query: { enabled: !!user?.id, queryKey: getListConversationsQueryKey({ userId: user?.id }) }
  });
  
  const { data: messages, isLoading: msgsLoading } = useGetConversationMessages(activeConvId || 0, {
    query: { enabled: !!activeConvId, queryKey: getGetConversationMessagesQueryKey(activeConvId || 0) }
  });

  const createConv = useCreateConversation();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-select first conversation if none selected
  useEffect(() => {
    if (conversations?.length && !activeConvId) {
      setActiveConvId(conversations[0].id);
    }
  }, [conversations, activeConvId]);

  // Scroll to bottom when messages change or streaming updates
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingContent]);

  const handleNewConversation = () => {
    if (!user?.id) return;
    createConv.mutate({
      data: { title: "New Analysis", userId: user.id }
    }, {
      onSuccess: (newConv) => {
        setActiveConvId(newConv.id);
        queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
      }
    });
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !activeConvId || !user?.id || isStreaming) return;

    const userMessage = input.trim();
    setInput("");
    
    // Optimistically update UI (you would typically use queryClient.setQueryData here, but we'll let the refetch handle it after stream for simplicity, though the user message won't show immediately. Let's patch it so it feels responsive.)
    const prevMessages = queryClient.getQueryData<any>(getGetConversationMessagesQueryKey(activeConvId));
    if (prevMessages) {
      queryClient.setQueryData(getGetConversationMessagesQueryKey(activeConvId), [
        ...prevMessages,
        { id: Date.now(), role: 'user', content: userMessage, createdAt: new Date().toISOString() }
      ]);
    }

    setIsStreaming(true);
    setStreamingContent("");

    try {
      const response = await fetch(`/api/ai/conversations/${activeConvId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: userMessage, userId: user.id })
      });

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let streamBuffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6);
            if (dataStr.trim() === '[DONE]') continue;
            
            try {
              const data = JSON.parse(dataStr);
              if (data.done) break;
              if (data.content) {
                streamBuffer += data.content;
                setStreamingContent(streamBuffer);
              }
            } catch (e) {
              console.error("Failed to parse SSE data", e);
            }
          }
        }
      }
    } catch (err) {
      console.error("Streaming failed", err);
    } finally {
      setIsStreaming(false);
      setStreamingContent("");
      queryClient.invalidateQueries({ queryKey: getGetConversationMessagesQueryKey(activeConvId) });
    }
  };

  return (
    <div className="h-[calc(100vh-6rem)] flex gap-6">
      {/* Sidebar */}
      <Card className="w-80 flex flex-col bg-card border-border shrink-0">
        <div className="p-4 border-b border-border/50">
          <Button onClick={handleNewConversation} disabled={createConv.isPending} className="w-full font-mono bg-primary text-primary-foreground hover:bg-primary/90">
            {createConv.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
            New Analysis Session
          </Button>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {convsLoading ? (
              [1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full mb-1 rounded-md" />)
            ) : conversations?.map(conv => (
              <button
                key={conv.id}
                onClick={() => setActiveConvId(conv.id)}
                className={cn(
                  "w-full text-left px-3 py-3 rounded-md text-sm transition-colors flex flex-col gap-1",
                  activeConvId === conv.id 
                    ? "bg-secondary text-foreground" 
                    : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                )}
              >
                <span className="font-medium truncate">{conv.title}</span>
                <span className="text-[10px] font-mono opacity-50">{format(parseISO(conv.createdAt), 'MMM d, yyyy')}</span>
              </button>
            ))}
          </div>
        </ScrollArea>
      </Card>

      {/* Main Chat Area */}
      <Card className="flex-1 flex flex-col bg-card border-border overflow-hidden">
        {activeConvId ? (
          <>
            <div className="p-4 border-b border-border/50 flex items-center gap-2 shrink-0 bg-background/50">
              <Sparkles className="h-5 w-5 text-primary" />
              <h2 className="font-mono text-sm font-semibold tracking-wide text-foreground">
                {conversations?.find(c => c.id === activeConvId)?.title || "Session"}
              </h2>
            </div>
            
            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-6"
            >
              {msgsLoading ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : messages?.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-center max-w-md mx-auto">
                  <Bot className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <p className="font-mono mb-2 text-foreground">EvoPredict AI Ready</p>
                  <p className="text-sm">Ask about viral strains, mutation trends, or request risk assessments for specific regions.</p>
                </div>
              ) : (
                <>
                  {messages?.map((msg, idx) => (
                    <div key={idx} className={cn("flex gap-4 max-w-3xl", msg.role === 'user' ? "ml-auto flex-row-reverse" : "")}>
                      <div className={cn(
                        "h-8 w-8 shrink-0 rounded-md flex items-center justify-center border",
                        msg.role === 'user' 
                          ? "bg-secondary border-border" 
                          : "bg-primary/10 border-primary/30 text-primary"
                      )}>
                        {msg.role === 'user' ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                      </div>
                      <div className={cn(
                        "px-4 py-3 rounded-xl text-sm leading-relaxed",
                        msg.role === 'user' 
                          ? "bg-primary text-primary-foreground" 
                          : "bg-secondary/50 text-foreground border border-border"
                      )}>
                        <div className="whitespace-pre-wrap">{msg.content}</div>
                      </div>
                    </div>
                  ))}
                  
                  {isStreaming && (
                    <div className="flex gap-4 max-w-3xl">
                      <div className="h-8 w-8 shrink-0 rounded-md flex items-center justify-center border bg-primary/10 border-primary/30 text-primary">
                        <Bot className="h-4 w-4" />
                      </div>
                      <div className="px-4 py-3 rounded-xl text-sm leading-relaxed bg-secondary/50 text-foreground border border-border">
                        {streamingContent ? (
                          <div className="whitespace-pre-wrap">{streamingContent}</div>
                        ) : (
                          <div className="flex gap-1 items-center h-5">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary/50 animate-bounce"></span>
                            <span className="w-1.5 h-1.5 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                            <span className="w-1.5 h-1.5 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="p-4 border-t border-border/50 shrink-0 bg-background/50">
              <form onSubmit={handleSend} className="relative flex items-center">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Query mutation database or request analysis..."
                  className="pr-12 bg-background border-border h-12 focus-visible:ring-primary font-mono text-sm"
                  disabled={isStreaming}
                />
                <Button 
                  type="submit" 
                  size="icon" 
                  className="absolute right-1.5 h-9 w-9 bg-primary text-primary-foreground hover:bg-primary/90"
                  disabled={!input.trim() || isStreaming}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-full text-muted-foreground font-mono">
            Select or create a session to begin
          </div>
        )}
      </Card>
    </div>
  );
}
