export interface TextClassificationDataset { readonly task: 'text-classification'; readonly id: string; readonly documents: readonly { readonly id: string; readonly text: string; readonly label: string; readonly groupId: string }[]; readonly language: string }
export interface TextClassificationInput { readonly task: 'text-classification'; readonly text: string }
export interface NaiveBayesConfiguration { readonly alpha: number }
export interface VocabularyState { readonly vocabulary: readonly string[]; readonly idf: readonly number[]; readonly unknownTokens: 'ignore' | 'reject' }
