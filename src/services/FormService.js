const {
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ActionRowBuilder
} = require('discord.js');

class FormService {
    /**
     * Build Discord Modal for custom ticket form
     * @param {String} panelId 
     * @param {Object} option 
     * @returns {ModalBuilder|null}
     */
    static buildFormModal(panelId, option) {
        if (!option.formQuestions || option.formQuestions.length === 0) return null;

        const modal = new ModalBuilder()
            .setCustomId(`ticket:form:${panelId}:${option.optionId}`)
            .setTitle((option.label + ' Details').slice(0, 45));

        // Max 5 text inputs per modal (Discord limitation)
        const questions = option.formQuestions.slice(0, 5);

        for (let idx = 0; idx < questions.length; idx++) {
            const q = questions[idx];
            const fieldId = q.id || `field_${idx}`;

            const input = new TextInputBuilder()
                .setCustomId(fieldId)
                .setLabel((q.label || `Question ${idx + 1}`).slice(0, 45))
                .setStyle(q.style === 'PARAGRAPH' ? TextInputStyle.Paragraph : TextInputStyle.Short)
                .setRequired(q.required !== false);

            if (q.placeholder) input.setPlaceholder(q.placeholder.slice(0, 100));
            if (q.minLength && q.minLength > 0) input.setMinLength(q.minLength);
            if (q.maxLength && q.maxLength > 0) input.setMaxLength(Math.min(q.maxLength, 4000));

            modal.addComponents(new ActionRowBuilder().addComponents(input));
        }

        return modal;
    }

    /**
     * Extract submitted form fields from modal interaction
     * @param {import('discord.js').ModalSubmitInteraction} interaction 
     * @param {Object} option 
     * @returns {Map<String, String>}
     */
    static extractFormAnswers(interaction, option) {
        const answers = new Map();
        if (!option.formQuestions) return answers;

        for (let idx = 0; idx < option.formQuestions.length; idx++) {
            const q = option.formQuestions[idx];
            const fieldId = q.id || `field_${idx}`;
            try {
                const value = interaction.fields.getTextInputValue(fieldId);
                if (value) answers.set(q.label || fieldId, value);
            } catch (err) {
                // Ignore if not present
            }
        }

        // Fallback: iterate over all fields in interaction
        if (answers.size === 0 && interaction.fields?.fields?.size > 0) {
            interaction.fields.fields.forEach((field, customId) => {
                if (field.value) {
                    answers.set(customId, field.value);
                }
            });
        }

        return answers;
    }
}

module.exports = FormService;
