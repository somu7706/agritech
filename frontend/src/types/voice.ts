export interface SpeechRecognitionEvent {
    resultIndex: number;
    results: {
        [key: number]: {
            [key: number]: {
                transcript: string;
            };
            isFinal: boolean;
        };
        length: number;
    };
}

export interface SpeechRecognitionErrorEvent {
    error: string;
}
