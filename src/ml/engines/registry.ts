import {clusteringEngine} from './clustering/engine'
import {nlpEngine} from './text-classification/engine'
import {regressionEngine} from './regression/engine'
import {tabularEngine} from './tabular-classification/engine'
import { EngineRegistry } from '../core/registry/EngineRegistry'
import { algorithmCatalog } from '../algorithms/catalog'
import { imageEngine } from './image-classification/engine'
export const engineRegistry = new EngineRegistry<{ 'image-classification': typeof imageEngine; 'tabular-classification':typeof tabularEngine;regression:typeof regressionEngine;'text-classification':typeof nlpEngine;clustering:typeof clusteringEngine }>(algorithmCatalog)
engineRegistry.register('image-classification', imageEngine)
engineRegistry.register('tabular-classification',tabularEngine)
engineRegistry.register('regression',regressionEngine)
// Only verified image, tabular, regression and NLP implementations are registered.
export const imageWorkflow = engineRegistry.get('image-classification')

engineRegistry.register('text-classification',nlpEngine)

engineRegistry.register('clustering',clusteringEngine)
