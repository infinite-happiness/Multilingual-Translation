# translation step
reuse the translation step sentence interface when editing a sentence in final text, so you can add words copy, etc and do everything from there as well

# non-latin prompts
keeping exact characters won't work if non-latin, so a setting in language needs to handle this
for example: translate, keep and transliterate, which affects the prompt

# p by p
when there are no active filters, create a button where you show all sentences, and otherwise only display one paragraph-by-paragraph, unless there are less than ten sentences in a paragraph, where you can display as many paragraphs as there are and the total is less than 10 sentences, where 10 is a number you can change in the top of the code

## quick
translation step only, when the cursor is inside the translating or comment input, or in the last translation box where a copy button was clicked (the active translation box), at the bottom left of the translation box, as well as always displayed above and below all sentences:
active box only: x/y where x is sentence number and y total number of sentences (don't change the existing sentence number and done icon)
below that: in-memory variable of how many translated sentences and paragraphs were created and changed this session
below that: add a percentage of how much is completed

## big
translation step only, on the left aligned to the side of copy prompt button, add prepend/append sentence buttons (of the same paragraph), and in the first sentence of a paragraph, add an prepend paragraph button (which adds a sentence that belongs to another paragraph), and at the last sentence of a paragraph add an append paragraph button
add the prepend/append buttons as options for a + icon button on the left side

# english dict from audio booker

# importing a full file makes the save icon orange without making changes

# simple mode
make simple mode default, an icon in between light dark mode and info
the button toggles into advanced mode
in simple mode the dictionary import button is hidden, as well as the export button in the sidebar

# Rename Folder
When you click a folder, its global settings (use these settings for all X in the folder) should be available, as well as rename it. When you click the folder step, the current folder should be in the input area, and making changes there should ask if user wants to rename folder, move to that folder, or cancel. Clicking an existing other folder means move there.

# Dictionary
Custom fields are per language translated from? Maybe, depends if it's complicated.
Can't delete empty dict, even though the ui says the dict will be created when there are words.
it Importing a dictionary should be done from the same import button that already exists in the sidebar, which can import tsv file and should, if trivial, automatically differentiate translation files from dictionary files, or otherwise ask the user in a dialog.
Importing a dictionary should use the same rules as importing a project, being able to tick and select words and translations to import.

# Later
# Languages
Clicking Done when a source language is written but not added removes it. Make it add it. Multiple to-languages can be added, which doesn't make sense. When a to-language is selected make its button highlighted as well as the text inserted in the input.

## Bottom menu
The bottom left menu is hard coded, but should be derived from a json in another repo.

## Zip
Investigate how difficult it would be to save as .zip instead of json. In case of .zip, also some version control could be there. Like daily backups, so once a save happens on a different date than the prev a new file is created, keeping backups 7 days back in the zip.

## automatic backup
create a placeholder, collapsed by default, with instructions for a sign in, google cloud api key etc for automatically creating spreadsheets of the translations and dictionaries, as well as google docs with finished translations
