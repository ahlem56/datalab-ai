import type { ModelCard, SerializedModelArtifact } from '../persistence/types'
const safe=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function modelCard(artifact:SerializedModelArtifact):ModelCard{
  const {manifest:m,metadata:d}=artifact,evaluation=d.evaluations.at(-1),training=d.training
  return {markdown:`# ${safe(d.name)} — Model Card

Format ${m.formatVersion}; original model ${m.modelId}; created ${m.createdAt}.

## Overview
Task: image classification. Intended use: ${safe(d.intendedUse)||'Unknown / not supplied'}.
Description: ${safe(d.description)||'Not supplied'}.
TensorFlow.js ${m.framework.version}; MobileNet V2 alpha 1.0, package ${m.backbone.packageVersion}.
Head: ${m.classifier.inputDimension} → Dense 128 ReLU → Dropout 0.2 → Dense ${m.classifier.outputDimension} Softmax; ${m.classifier.parameters} trainable parameters.

## Dataset
Frozen classes: ${m.classes.map(item=>`${safe(item.name)} (${item.index})`).join(', ')}.
Train / validation / test counts: ${d.counts.training ?? 'unknown'} / ${d.counts.validation ?? 'unknown'} / ${d.counts.test ?? 'unknown'}.
Provenance: ${safe(d.datasetProvenance)||'Unknown / not supplied'}.
No source images, private embeddings or complete project are included. Group independence is limited by recorded provenance; byte hashing is not perceptual duplicate detection.

## Training
${training?`Completed epochs ${training.history.length}; batch ${training.config.batchSize}; learning rate ${training.config.learningRate}; initialization seed ${training.config.initializationSeed}; duration ${training.durationMs.toFixed(1)} ms.`:'Full training history unavailable.'}
Optimizer Adam, categorical cross-entropy. Selected validation checkpoint epoch ${m.checkpoint.epoch}, loss ${m.checkpoint.validationLoss}, accuracy ${m.checkpoint.validationAccuracy}. Adam state is not retained; this is an inference artifact, not a training-resumption checkpoint.

## Historical evaluation
${evaluation?`Recorded ${evaluation.evaluatedAt}, mode ${evaluation.mode}. Accuracy ${evaluation.metrics.accuracy}; loss ${evaluation.metrics.loss}; macro precision ${evaluation.metrics.macroPrecision}; macro recall ${evaluation.metrics.macroRecall}; macro F1 ${evaluation.metrics.macroF1}; weighted F1 ${evaluation.metrics.weightedF1}.
Per-class: ${evaluation.metrics.perClass.map(item=>`${safe(item.name)}: precision ${item.precision}, recall ${item.recall}, F1 ${item.f1}, support ${item.support}`).join('; ')}.
Confusion counts (actual rows, predicted columns): ${JSON.stringify(evaluation.matrix.counts)}.
This is preserved historical metadata, not a new independent evaluation of this restored/imported copy.`:'Not evaluated / no recorded results supplied.'}

## Limitations
Small or imbalanced datasets, potential overfitting, domain shift and unknown source grouping can limit generalization. Softmax scores are uncalibrated; unsupported objects can receive high scores. No real-world performance or hardware-independent latency guarantee. A consulted test set does not become untouched after reload or import.

## Integration and dependency
Required backbone: ${m.backbone.source}; identity ${m.backbone.weightsIdentity}.
Required preprocessing: ${m.preprocessing.version}; RGB [0,255]; MobileNet API alone normalizes to [0,1] and bilinearly stretches to 224×224 with alignCorners=true.
The head cannot classify raw images alone. Internet may be needed for the original backbone and pinned JavaScript packages. Backbone weights are not redistributed. See README.md and example/ for an independent local HTTP example. Output indices follow labels.json; threshold abstention is not unknown-object detection.

## License
User-provided model/dataset license: ${safe(d.license)||'Unknown / not supplied'}. No license or redistribution rights are inferred from checksums. Dependencies carry their own licenses.
`}
}
