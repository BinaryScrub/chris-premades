import {automationUtils, dialogUtils, itemUtils, queryUtils, tokenUtils, workflowUtils} from '../../../../../proxy.mjs';
function getSpellLevel(item, workflow) {
    if (item?.type !== 'spell') return;
    return workflowUtils.getCastLevel(workflow ?? {item}) ?? item.system.level;
}
function isImmuneTo(document, item, workflow) {
    const level = getSpellLevel(item, workflow);
    return level !== undefined && level <= automationUtils.getConfigValue(document, 'maxLevel');
}
async function wishesToBeAffected(document, workflow, token) {
    if (workflow.actor?.uuid === document.actor.uuid) return true;
    const prompt = automationUtils.getConfigValue(document, 'prompt');
    if (prompt === 'never') return false;
    if (prompt === 'nonHostile' && (!workflow.token || tokenUtils.isEnemy(workflow.token.document, token))) return false;
    const userId = queryUtils.firstOwner(document.actor, true);
    return await dialogUtils.confirm(document.name, _loc('CHRISPREMADES.Macros.Legacy.LimitedMagicImmunity.Allow', {name: token.name, spell: workflow.item.name}), {userId});
}
async function targeted({document, workflow, sourceToken}) {
    if (!sourceToken?.actor) return;
    if (!isImmuneTo(document, workflow.item, workflow)) return;
    if (await wishesToBeAffected(document, workflow, sourceToken)) return;
    await workflowUtils.removeTargets(workflow, [sourceToken]);
}
async function save({config, document, options}) {
    if (options.advantage) return;
    const source = workflowUtils.getSaveSource(config);
    if (!source || !itemUtils.isMagical(source.item)) return;
    const workflow = config.midiOptions?.workflowId ? MidiQOL.Workflow.getWorkflow(config.midiOptions.workflowId) : undefined;
    if (isImmuneTo(document, source.item, workflow)) return;
    options.advantage = true;
}
export const rakshasaLimitedMagicImmunity = {
    name: 'Limited Magic Immunity',
    version: '2.1.11',
    rules: '2014',
    notes: 'Spells at or below the max level that target the creature drop it from their targets. Spells cast by the creature itself always affect it. Saves against any other spell or magical effect (an item with the Magical property) roll with Advantage. Effects applied without a targeted roll, such as auras and regions entered later, are not blocked.',
    roll: [
        {
            pass: 'targetPreambleComplete',
            macro: targeted,
            priority: 30
        }
    ],
    save: [
        {
            pass: 'actorSituational',
            macro: save,
            priority: 50
        }
    ],
    config: {
        prompt: {
            default: 'nonHostile',
            type: 'select',
            label: 'CHRISPREMADES.Macros.Legacy.LimitedMagicImmunity.Prompt.Label',
            hint: 'CHRISPREMADES.Macros.Legacy.LimitedMagicImmunity.Prompt.Hint',
            category: 'behavior',
            options: [
                {value: 'nonHostile', label: 'CHRISPREMADES.Macros.Legacy.LimitedMagicImmunity.Prompt.NonHostile'},
                {value: 'always', label: 'CHRISPREMADES.Macros.Legacy.LimitedMagicImmunity.Prompt.Always'},
                {value: 'never', label: 'CHRISPREMADES.Macros.Legacy.LimitedMagicImmunity.Prompt.Never'}
            ]
        },
        maxLevel: {
            default: 6,
            type: 'number',
            label: 'CHRISPREMADES.Config.MaxSpellLevel',
            category: 'homebrew'
        }
    }
};
