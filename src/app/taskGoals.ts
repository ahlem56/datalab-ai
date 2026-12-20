import type {MLTask} from '../ml/core/types/domain'
export const taskGoals:Record<MLTask,{goal:string;example:string;short:string}>={
 'image-classification':{goal:'Recognize images',example:'Sort paper, plastic and metal from photographs.',short:'Vision'},
 'tabular-classification':{goal:'Predict a category',example:'Explore whether a customer is likely to leave.',short:'Categories'},
 regression:{goal:'Predict a value',example:'Estimate a price, sales or energy consumption.',short:'Numbers'},
 'text-classification':{goal:'Classify text',example:'Separate spam from everyday messages.',short:'Language'},
 clustering:{goal:'Discover groups',example:'Find customers with similar purchasing patterns.',short:'Groups'},
}
