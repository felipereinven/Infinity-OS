import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { MessageSquare, User, CheckCheck, Check, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface Conversation {
  id: number;
  integrationId: number;
  contactName: string;
  contactPhone: string;
  contactAvatar?: string;
  lastMessageAt: string;
  lastMessagePreview: string;
  unreadCount: number;
  clientId?: number;
  client?: {
    id: number;
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
  };
  integration?: {
    id: number;
    platform: {
      name: string;
      displayName: string;
      icon: string;
      color: string;
    };
  };
}

interface ConversationsListProps {
  conversations: Conversation[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export default function ConversationsList({ 
  conversations, 
  selectedId, 
  onSelect 
}: ConversationsListProps) {
  return (
    <div className="overflow-y-auto">
      {conversations.map((conversation) => (
        <div
          key={conversation.id}
          onClick={() => onSelect(conversation.id)}
          className={cn(
            "flex items-start p-4 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer border-b border-gray-200 dark:border-gray-700 transition-colors",
            selectedId === conversation.id && "bg-primary-50 dark:bg-primary-900/20 border-l-4 border-l-primary-500"
          )}
          data-testid={`conversation-${conversation.id}`}
        >
          {/* Avatar */}
          <div className="relative mr-3">
            <Avatar className="h-12 w-12">
              <AvatarImage src={conversation.contactAvatar} />
              <AvatarFallback className="bg-primary-100 text-primary-700">
                {conversation.contactName 
                  ? conversation.contactName.charAt(0).toUpperCase()
                  : <User className="h-5 w-5" />
                }
              </AvatarFallback>
            </Avatar>
            {/* Platform indicator */}
            <div 
              className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-2 border-white dark:border-gray-800 flex items-center justify-center text-white text-xs font-bold"
              style={{ backgroundColor: conversation.integration?.platform?.color || '#6B7280' }}
              title={conversation.integration?.platform?.displayName || 'Unknown'}
            >
              {(conversation.integration?.platform?.name === 'whatsapp_qr') ? 'W' :
               (conversation.integration?.platform?.name === 'whatsapp_business') ? 'W' :
               (conversation.integration?.platform?.name === 'telegram') ? 'T' :
               (conversation.integration?.platform?.name === 'instagram') ? 'I' :
               (conversation.integration?.platform?.name === 'facebook') ? 'F' : '?'}
            </div>
            
            {/* CRM client indicator */}
            {conversation.client && (
              <div 
                className="absolute -top-1 -left-1 w-5 h-5 rounded-full bg-blue-500 border-2 border-white dark:border-gray-800 flex items-center justify-center"
                title={`Cliente CRM: ${conversation.client.firstName} ${conversation.client.lastName}`}
              >
                <Building2 className="h-3 w-3 text-white" />
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                {conversation.contactName || conversation.contactPhone}
              </h3>
              <div className="flex items-center gap-2 ml-2">
                {conversation.unreadCount > 0 && (
                  <Badge variant="default" className="bg-primary-500 text-white text-xs px-2 py-1">
                    {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                  </Badge>
                )}
                <span className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(conversation.lastMessageAt), { 
                    addSuffix: true, 
                    locale: es 
                  })}
                </span>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <p className="text-sm text-muted-foreground truncate flex-1">
                {conversation.lastMessagePreview}
              </p>
            </div>

            {/* Phone number and client info */}
            <div className="flex items-center justify-between mt-1">
              <p className="text-xs text-muted-foreground">
                {conversation.contactPhone}
              </p>
              {conversation.client && (
                <div className="flex items-center gap-1 text-xs text-blue-600">
                  <Building2 className="h-3 w-3" />
                  <span className="truncate max-w-20" title={`${conversation.client.firstName} ${conversation.client.lastName}`}>
                    {conversation.client.firstName}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}