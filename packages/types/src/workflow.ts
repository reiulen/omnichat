export type WorkflowTriggerType =
  | 'message.received' | 'conversation.created' | 'conversation.resolved'
  | 'media.received' | 'keyword.matched' | 'inactivity.threshold'
  | 'wa_window.expiring' | 'assigned.to_agent'
  | 'order.created' | 'order.paid' | 'order.shipped' | 'order.delivered'
  | 'payment.expired' | 'stock.low'
  | 'contact.created' | 'lead.stage_changed' | 'contact.birthday' | 'contact.anniversary'
  | 'schedule.cron' | 'schedule.date' | 'webhook.received'

export type WorkflowActionType =
  | 'send_message' | 'send_wa_template' | 'send_wa_interactive'
  | 'send_agent_notification' | 'send_email'
  | 'assign_agent' | 'add_label' | 'remove_label'
  | 'snooze_conversation' | 'resolve_conversation'
  | 'escalate_to_human' | 'escalate_to_ai'
  | 'update_lead_stage' | 'add_crm_note' | 'update_contact_field' | 'add_to_segment'
  | 'create_order_draft' | 'send_payment_link' | 'update_order_status'
  | 'create_google_calendar_event' | 'add_row_to_google_sheet' | 'send_to_webhook'
