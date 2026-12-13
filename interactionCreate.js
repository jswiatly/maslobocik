const { Events, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
const sqlite3 = require('sqlite3').verbose();

// Tworzymy lub otwieramy bazę danych
const db = new sqlite3.Database('./bets.db', (err) => {
    if (err) {
        console.error('Błąd przy tworzeniu bazy danych:', err);
    } else {
        console.log('Baza danych została utworzona lub otwarta');
    }
});

// Tworzymy tabelę, jeśli nie istnieje
db.run(`
    CREATE TABLE IF NOT EXISTS bets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        option TEXT NOT NULL,
        amount INTEGER NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );
`, (err) => {
    if (err) {
        console.error('Błąd przy tworzeniu tabeli:', err);
    } else {
        console.log('Tabela została utworzona');
    }
});

module.exports = {
    name: Events.InteractionCreate,
    async execute(interaction) {
        if (!interaction.isStringSelectMenu()) return;

        if (interaction.customId === 'bet_option') {
            const selectedOption = interaction.values[0]; // "yes" lub "no"
            const optionLabel = selectedOption === 'yes' ? 'Tak' : 'Nie';

            // Tworzymy modal do wpisania kwoty
            const modal = new ModalBuilder()
                .setCustomId(`bet_modal_${selectedOption}`)
                .setTitle(`Obstawiasz na: ${optionLabel}`);

            const amountInput = new TextInputBuilder()
                .setCustomId('bet_amount')
                .setLabel('Ile chcesz obstawić?')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('Wpisz kwotę (np. 100)')
                .setRequired(true);

            const row = new ActionRowBuilder().addComponents(amountInput);

            modal.addComponents(row);

            await interaction.showModal(modal);
        }

        if (interaction.isModalSubmit()) {
            const [prefix, option] = interaction.customId.split('_'); // "bet_modal_yes" lub "bet_modal_no"

            if (prefix === 'bet' && option) {
                const amount = interaction.fields.getTextInputValue('bet_amount');
                const optionLabel = option === 'yes' ? 'Tak' : 'Nie';

                // Zatwierdzenie zakładu
                await interaction.reply({
                    content: `Zakład przyjęty! Obstawiasz **${amount}** na **${optionLabel}**.`,
                    ephemeral: true,
                });

                // Otwieramy ponownie połączenie z bazą danych
                db.run(`INSERT INTO bets (user_id, option, amount) VALUES (?, ?, ?)`, [
                    interaction.user.id,
                    option,
                    parseInt(amount),
                ], (err) => {
                    if (err) {
                        console.error('Błąd przy dodawaniu zakładu:', err);
                    } else {
                        console.log('Zakład został zapisany w bazie danych');
                    }
                });
            }
        }
    },
};
