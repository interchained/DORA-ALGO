/** Concierge Intelligence — offline deterministic engine, no I/O. */
export declare const VERSION = "1.1.0";
declare const BANK: {
    readonly open: {
        readonly label: "Warm introduction";
        readonly why: "Identify yourself and the salon without assuming the guest knows you.";
        readonly a: readonly ["Hi{guest}, it’s {{hostName}} over at {{businessName}}.", "Hey{guest}, {{hostName}} here from {{businessName}}.", "Hello{guest}, this is {{hostName}} calling from {{businessName}}."];
        readonly b: readonly ["How have you been?", "How are you doing today?", "Do you have a quick moment to talk?"];
    };
    readonly owner: {
        readonly label: "Establish ownership";
        readonly why: "Clarify who you are only when familiarity is absent or uncertain.";
        readonly a: readonly ["I wanted to introduce myself as one of the owners of {{businessName}}.", "I’m one of the owners here at {{businessName}}.", "I’m {{hostName}}, one of the owners of {{businessName}}, alongside {{cohostName}}."];
        readonly b: readonly ["I wanted to personally introduce myself and let you know we’re here if you need anything.", "We’d love to make it easier for you to reach us directly.", "I’m reaching out personally to reconnect with our guests and share our updated contact information."];
    };
    readonly cohost: {
        readonly label: "Bridge through your co-host";
        readonly why: "Build on the existing relationship rather than restarting it.";
        readonly a: readonly ["I’m {{hostName}}, and I run {{businessName}} together with my co-host, {{cohostName}}.", "You may know my co-host, {{cohostName}}. I’m {{hostName}}, and we’re the owners of {{businessName}}."];
        readonly b: readonly ["I wanted to make sure you have a direct way to reach us.", "I’m happy to help coordinate anything you need with the salon.", "I wanted to say hello and let you know I’m available to assist you."];
    };
    readonly reconnect: {
        readonly label: "Reconnect naturally";
        readonly why: "Acknowledge familiarity and give the guest room to speak.";
        readonly a: readonly ["It’s great to catch up with you.", "I’m glad I caught you.", "It’s lovely to hear from you."];
        readonly b: readonly ["How have things been with you lately?", "How’s everything going on your end?", "What have you been up to lately?"];
    };
    readonly concierge: {
        readonly label: "Establish concierge access";
        readonly why: "Provide a useful contact channel without making an appointment a condition.";
        readonly a: readonly ["We’ve set up a dedicated concierge line: {{conciergeNumber}}.", "Our new direct call and text number is {{conciergeNumber}}.", "You can now reach our concierge directly at {{conciergeNumber}}."];
        readonly b: readonly ["Please feel free to save it for when you need us.", "You’re welcome to call or text whenever you need help with an appointment or a question.", "We’d be happy to help coordinate your visits whenever you need us."];
    };
    readonly discover: {
        readonly label: "Discover an actual need";
        readonly why: "Ask one open question; avoid assuming service or readiness.";
        readonly a: readonly ["Is there anything we could help you with at the moment?", "Have you been thinking about anything different for your hair?", "Is there anything you’ve been wanting to ask us about?"];
        readonly b: readonly ["I’m happy to help if you’d like.", "We can always explore options together.", "Whenever it’s useful to you, we’re here."];
    };
    readonly service: {
        readonly label: "Clarify service";
        readonly why: "Establish the desired service before offering an appointment.";
        readonly a: readonly ["What were you hoping to have done?", "Were you thinking about maintaining your current look or trying something different?", "What would you like us to help you with?"];
        readonly b: readonly ["I’d be happy to help find the right service.", "We can work out what makes sense for you.", "That will help me coordinate the right appointment."];
    };
    readonly style: {
        readonly label: "Clarify stylist preference";
        readonly why: "Preserve the guest’s relationship with a preferred stylist.";
        readonly a: readonly ["Is there someone on our team you’d prefer to see?", "Do you have a preferred stylist, or are you flexible?", "Would you like me to help pair you with someone?"];
        readonly b: readonly ["We can work around your preference.", "I’d be happy to help coordinate that."];
    };
    readonly time: {
        readonly label: "Establish timing";
        readonly why: "Discover scheduling needs; no unverified promises of availability.";
        readonly a: readonly ["What days or times usually work best for you?", "Would you prefer something sooner or a little further out?", "When would be most convenient for you?"];
        readonly b: readonly ["I can check what we actually have available.", "I’d be happy to look at options for you.", "We can see what works around your schedule."];
    };
    readonly booking: {
        readonly label: "Offer booking assistance";
        readonly why: "Only offer to check availability; confirm the actual booking in the CRM.";
        readonly a: readonly ["Would you like me to check our availability for you?", "I’d be happy to look at the schedule with you.", "If you’re ready, I can help coordinate your next visit."];
        readonly b: readonly ["We’ll confirm the details together before booking.", "We can see what works without committing you to anything.", "I’ll check the actual openings before making any promises."];
    };
    readonly busy: {
        readonly label: "Respect their time";
        readonly why: "The guest said they cannot talk; acknowledge and allow a callback preference to be observed.";
        readonly a: readonly ["Of course, I don’t want to interrupt your day.", "Absolutely, I’ll let you get back to what you’re doing.", "No worries at all."];
        readonly b: readonly ["Would you prefer to reach out to us when it’s convenient, or would you like me to call another time?", "Is there a better time you’d like me to reach you, or shall I leave it with you?", "You’re welcome to contact {{businessName}} whenever it works for you."];
    };
    readonly price: {
        readonly label: "Explore service and budget transparently";
        readonly why: "Offer consultation or pricing clarity without inventing discounts.";
        readonly a: readonly ["I understand. We can look at service options that make sense for what you need.", "Absolutely, I want you to know the cost before you decide.", "I appreciate you telling me that."];
        readonly b: readonly ["Would it help if we looked at suitable services and confirmed the pricing first?", "If you’d like, we can arrange a consultation to explore options within your budget.", "Would you like me to check what options are appropriate before you make any decision?"];
    };
    readonly elsewhere: {
        readonly label: "Respect their current stylist";
        readonly why: "Do not pressure the guest to leave a relationship they value.";
        readonly a: readonly ["I’m glad you’ve found someone you’re comfortable with.", "I understand; finding a stylist you trust is very personal.", "I appreciate you letting me know."];
        readonly b: readonly ["Our door is always open if you ever need something we can help with.", "You’re always welcome to reach out if you need a product or a service in the future.", "I mainly wanted you to know that we’re available if you ever need us."];
    };
    readonly complaint: {
        readonly label: "Listen to service feedback";
        readonly why: "Prioritize listening and accountability over booking.";
        readonly a: readonly ["I’m sorry to hear your experience wasn’t what you hoped for.", "I appreciate you being candid with me.", "I’m sorry that happened."];
        readonly b: readonly ["Would you be comfortable telling me a little more about what happened?", "I’d like to understand your experience better, if you’re comfortable sharing it.", "What would you have liked us to do differently?"];
    };
    readonly recovery: {
        readonly label: "Offer an appropriate recovery path";
        readonly why: "Offer owner assistance without promising compensation or a result.";
        readonly a: readonly ["Thank you for explaining that to me.", "I appreciate the opportunity to understand your experience.", "That’s something I take seriously as an owner."];
        readonly b: readonly ["If you’d like, I can look into it and discuss an appropriate next step with you.", "Would you be comfortable with me reviewing this and following up?", "If you ever want to explore a return visit, I’d be happy to personally coordinate a consultation."];
    };
    readonly occasion: {
        readonly label: "Explore future timing";
        readonly why: "Let the guest determine the timeline and whether a consultation is helpful.";
        readonly a: readonly ["That sounds like something we could help you plan for.", "We’d love to help whenever the timing is right.", "I’d be happy to discuss your timeline."];
        readonly b: readonly ["Would a consultation ahead of time be useful to you?", "When would you ideally want to start planning your hair?", "Is there a timeframe you’d like us to keep in mind?"];
    };
    readonly booked: {
        readonly label: "Support existing appointment";
        readonly why: "Avoid duplicate bookings; offer preparation or changes only if requested.";
        readonly a: readonly ["Thanks for letting me know.", "I appreciate the update.", "I’m glad we could connect."];
        readonly b: readonly ["Would you like me to check the details?", "If you need to make any changes, we’d be happy to help.", "Is there anything you’d like me to look into?"];
    };
    readonly notready: {
        readonly label: "Leave the door open";
        readonly why: "Respect that the guest does not currently want to book.";
        readonly a: readonly ["Of course, there’s no rush.", "That’s absolutely fine.", "I completely understand."];
        readonly b: readonly ["We’d love to see you whenever the time is right for you.", "I mainly wanted you to know we’re here whenever you need us.", "Feel free to reach out whenever it’s convenient for you."];
    };
    readonly verify: {
        readonly label: "Offer independent verification";
        readonly why: "Clearly explain the owner outreach and allow verification via established channels.";
        readonly a: readonly ["That’s a fair question. I’m calling as an owner of {{businessName}} to reconnect with previous guests and share our concierge contact information.", "I understand your caution. This is personal outreach from {{businessName}}, and we’d love to welcome you back if you’re interested."];
        readonly b: readonly ["You can verify us through our established main salon number or official website; I’m not asking for payment or personal information.", "Please feel free to look us up independently. There’s no obligation to continue this call."];
    };
    readonly voicemail: {
        readonly label: "Brief voicemail";
        readonly why: "Keep the message non-sensitive and do not assume permission for further outreach.";
        readonly a: readonly ["Hi, this is {{hostName}} from {{businessName}}.", "Hello, {{hostName}} here from {{businessName}}."];
        readonly b: readonly ["I wanted to share our updated concierge contact information. If you’d like to reach us, call or text {{conciergeNumber}}. Have a lovely day.", "I was reaching out personally to say hello. You can reach our concierge at {{conciergeNumber}} whenever you need us. Thank you."];
    };
    readonly close: {
        readonly label: "Warm close";
        readonly why: "Close the conversation without introducing unnecessary new asks.";
        readonly a: readonly ["It was lovely speaking with you.", "Thank you for taking a moment to talk with me.", "I appreciate your time today."];
        readonly b: readonly ["Have a wonderful day.", "We’re here whenever you need us.", "Take care, and enjoy the rest of your day."];
    };
};
export type Objective = keyof typeof BANK;
export type Signal = 'unknown' | 'start' | 'warm' | 'new' | 'ready' | 'busy' | 'timing' | 'price' | 'elsewhere' | 'complaint' | 'occasion' | 'booked' | 'notready' | 'skeptic' | 'voicemail' | 'done' | 'continue' | 'recovery_requested';
export type Familiarity = 'unknown' | 'new' | 'host' | 'cohost' | 'both';
export type Concierge = 'unknown' | 'provided' | 'known' | 'declined';
export interface Context {
    guest: string;
    familiarity: Familiarity;
    concierge: Concierge;
    service: string;
    stylist: string;
    availability: string;
    existingAppointment: boolean;
}
export type Patch = Partial<Context>;
export interface Script {
    objective: Objective;
    text: string;
    reason: string;
    variant: number;
    total: number;
    cycle: number;
    token: string;
}
export interface Pack {
    hostName?: string;
    businessName?: string;
    cohostName?: string;
    conciergeNumber?: string;
    wording?: Partial<Record<Objective, string[]>>;
}
export type Suppression = 'missing-details' | 'verified-appointment' | 'reported-appointment' | 'delivered' | 'known' | 'declined';
export interface State {
    reasons: Partial<Record<Objective, Suppression>>;
    pack: Pack;
    intent: Signal;
    suspended: Signal[];
    achieved: Objective[];
    suppressed: Objective[];
    observations: Signal[];
    version: string;
    seed: string;
    appointmentReported: boolean;
    context: Context;
    signal: Signal;
    queue: Objective[];
    completed: Objective[];
    rotations: Partial<Record<Objective, number>>;
    phase: 'active' | 'awaiting' | 'closed';
    revision: number;
    history: {
        signal: Signal;
        script: Script;
    }[];
}
export type Event = {
    type: 'observe';
    signal: Signal | readonly Signal[];
    patch?: Patch;
} | {
    type: 'suspend' | 'resume' | 'discard';
} | {
    type: 'replace';
    token: string;
} | {
    type: 'used';
    token: string;
} | {
    type: 'end';
};
export declare function createSession(seed: string, context?: Patch, pack?: Pack): State;
export declare function current(s: State): Script | null;
/** Pure transition. No timestamps, randomness, I/O or external actions. */
export declare function dispatch(state: State, event: Event): State;
export declare function replay(seed: string, context: Patch, events: readonly Event[], pack?: Pack): State;
export declare function catalog(pack?: Pack): {
    id: Objective;
    label: "Warm introduction" | "Establish ownership" | "Bridge through your co-host" | "Reconnect naturally" | "Establish concierge access" | "Discover an actual need" | "Clarify service" | "Clarify stylist preference" | "Establish timing" | "Offer booking assistance" | "Respect their time" | "Explore service and budget transparently" | "Respect their current stylist" | "Listen to service feedback" | "Offer an appropriate recovery path" | "Explore future timing" | "Support existing appointment" | "Leave the door open" | "Offer independent verification" | "Brief voicemail" | "Warm close";
    reason: "Identify yourself and the salon without assuming the guest knows you." | "Clarify who you are only when familiarity is absent or uncertain." | "Build on the existing relationship rather than restarting it." | "Acknowledge familiarity and give the guest room to speak." | "Provide a useful contact channel without making an appointment a condition." | "Ask one open question; avoid assuming service or readiness." | "Establish the desired service before offering an appointment." | "Preserve the guest’s relationship with a preferred stylist." | "Discover scheduling needs; no unverified promises of availability." | "Only offer to check availability; confirm the actual booking in the CRM." | "The guest said they cannot talk; acknowledge and allow a callback preference to be observed." | "Offer consultation or pricing clarity without inventing discounts." | "Do not pressure the guest to leave a relationship they value." | "Prioritize listening and accountability over booking." | "Offer owner assistance without promising compensation or a result." | "Let the guest determine the timeline and whether a consultation is helpful." | "Avoid duplicate bookings; offer preparation or changes only if requested." | "Respect that the guest does not currently want to book." | "Clearly explain the owner outreach and allow verification via established channels." | "Keep the message non-sensitive and do not assume permission for further outreach." | "Close the conversation without introducing unnecessary new asks.";
    variants: number;
}[];
export declare function exportRecord(s: State): {
    decision: {
        intent: Signal;
        observations: Signal[];
        suspended: Signal[];
        achieved: ("time" | "open" | "verify" | "style" | "close" | "busy" | "price" | "elsewhere" | "complaint" | "occasion" | "booked" | "notready" | "voicemail" | "cohost" | "owner" | "reconnect" | "concierge" | "discover" | "service" | "booking" | "recovery")[];
        reasons: {
            time?: Suppression | undefined;
            open?: Suppression | undefined;
            verify?: Suppression | undefined;
            style?: Suppression | undefined;
            close?: Suppression | undefined;
            busy?: Suppression | undefined;
            price?: Suppression | undefined;
            elsewhere?: Suppression | undefined;
            complaint?: Suppression | undefined;
            occasion?: Suppression | undefined;
            booked?: Suppression | undefined;
            notready?: Suppression | undefined;
            voicemail?: Suppression | undefined;
            cohost?: Suppression | undefined;
            owner?: Suppression | undefined;
            reconnect?: Suppression | undefined;
            concierge?: Suppression | undefined;
            discover?: Suppression | undefined;
            service?: Suppression | undefined;
            booking?: Suppression | undefined;
            recovery?: Suppression | undefined;
        };
        suppressed: ("time" | "open" | "verify" | "style" | "close" | "busy" | "price" | "elsewhere" | "complaint" | "occasion" | "booked" | "notready" | "voicemail" | "cohost" | "owner" | "reconnect" | "concierge" | "discover" | "service" | "booking" | "recovery")[];
        revision: number;
    };
    schema: string;
    engineVersion: string;
    appointmentReported: boolean;
    context: {
        guest: string;
        familiarity: Familiarity;
        concierge: Concierge;
        service: string;
        stylist: string;
        availability: string;
        existingAppointment: boolean;
    };
    observedSignal: Signal;
    phase: "active" | "closed" | "awaiting";
    operatorMarkedScripts: {
        signal: Signal;
        script: {
            objective: Objective;
            text: string;
            reason: string;
            variant: number;
            total: number;
            cycle: number;
            token: string;
        };
    }[];
    nextObjectives: ("time" | "open" | "verify" | "style" | "close" | "busy" | "price" | "elsewhere" | "complaint" | "occasion" | "booked" | "notready" | "voicemail" | "cohost" | "owner" | "reconnect" | "concierge" | "discover" | "service" | "booking" | "recovery")[];
};
/** Opt-in evidence reconstruction. No audit trail is retained by live dispatch. */
export declare function traceReplay(seed: string, context: Patch, events: readonly Event[], pack?: Pack): {
    schema: string;
    engineVersion: string;
    inputs: {
        seed: string;
        context: {
            guest?: string | undefined;
            familiarity?: Familiarity | undefined;
            concierge?: Concierge | undefined;
            service?: string | undefined;
            stylist?: string | undefined;
            availability?: string | undefined;
            existingAppointment?: boolean | undefined;
        };
        pack: Pack;
    };
    steps: {
        revision: number;
        event: Event | null;
        phase: "active" | "closed" | "awaiting";
        intent: Signal;
        context: {
            guest: string;
            familiarity: Familiarity;
            concierge: Concierge;
            service: string;
            stylist: string;
            availability: string;
            existingAppointment: boolean;
        };
        sources: {
            concierge?: number | undefined;
            service?: number | undefined;
            guest?: number | undefined;
            familiarity?: number | undefined;
            stylist?: number | undefined;
            availability?: number | undefined;
            existingAppointment?: number | undefined;
        };
        reportRevision: number | null;
        observations: Signal[];
        suspended: Signal[];
        achieved: ("time" | "open" | "verify" | "style" | "close" | "busy" | "price" | "elsewhere" | "complaint" | "occasion" | "booked" | "notready" | "voicemail" | "cohost" | "owner" | "reconnect" | "concierge" | "discover" | "service" | "booking" | "recovery")[];
        delivered: ("time" | "open" | "verify" | "style" | "close" | "busy" | "price" | "elsewhere" | "complaint" | "occasion" | "booked" | "notready" | "voicemail" | "cohost" | "owner" | "reconnect" | "concierge" | "discover" | "service" | "booking" | "recovery")[];
        suppression: {
            time?: Suppression | undefined;
            open?: Suppression | undefined;
            verify?: Suppression | undefined;
            style?: Suppression | undefined;
            close?: Suppression | undefined;
            busy?: Suppression | undefined;
            price?: Suppression | undefined;
            elsewhere?: Suppression | undefined;
            complaint?: Suppression | undefined;
            occasion?: Suppression | undefined;
            booked?: Suppression | undefined;
            notready?: Suppression | undefined;
            voicemail?: Suppression | undefined;
            cohost?: Suppression | undefined;
            owner?: Suppression | undefined;
            reconnect?: Suppression | undefined;
            concierge?: Suppression | undefined;
            discover?: Suppression | undefined;
            service?: Suppression | undefined;
            booking?: Suppression | undefined;
            recovery?: Suppression | undefined;
        };
        queue: ("time" | "open" | "verify" | "style" | "close" | "busy" | "price" | "elsewhere" | "complaint" | "occasion" | "booked" | "notready" | "voicemail" | "cohost" | "owner" | "reconnect" | "concierge" | "discover" | "service" | "booking" | "recovery")[];
        suggestion: Script | null;
    }[];
};
export {};
