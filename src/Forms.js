/**
 * The four Google Forms: team submission, judges, prize payout and Avalanche
 * Builder Hub sign-up. Forms collect no email addresses unless a question
 * asks for one, and only the payout and sign-up forms do.
 */

// Built when called, not when the file loads: Apps Script does not promise
// the order in which files load, so no file reads another's settings at load time.
function teamFormDescription_() {
  return (
    'Register your team as soon as it has formed: team name, track and team members are enough to start.\n\n' +
    'Then send this form again each time you have more (repository, contract address, transaction hashes), ' +
    'always with exactly the same team name. Your latest submission counts, so send everything you have each time.\n\n' +
    'Use the Avalanche Fuji testnet only (chain ID ' +
    FUJI.chainId +
    '). ' +
    'No real funds and no real customer information; use mock identities and test tokens.\n\n' +
    'Your repository and transactions are checked automatically as soon as you submit.'
  );
}

var ADDRESS_PATTERN_ = '\\s*0x[a-fA-F0-9]{40}\\s*';

/**
 * The privacy notice every form ends with, as POPIA section 18 asks: who
 * collects the answers, why, who sees them, where they go and how long they
 * are kept. The team form also says when code and answers go to an AI service.
 */
function privacyNotice_(purpose, sentToAi) {
  return (
    '\n\nPrivacy: ' +
    EVENT.organisers +
    ' collect these answers to ' +
    purpose +
    '. ' +
    'Only the organisers and judges see them' +
    (sentToAi
      ? ', except that your repository code and your answer on why your project needs a blockchain are sent to ' +
        'Anthropic, an AI service outside South Africa, to write a briefing for the judges'
      : '') +
    '. They are deleted ' +
    EVENT.retentionDays +
    ' days after the event, or sooner on request. ' +
    'Questions or requests: ' +
    EVENT.privacyContact +
    '.'
  );
}

/** True when both privacy settings hold real text rather than the placeholder or nothing. */
function isPrivacyConfigured_(event) {
  return [event.organisers, event.privacyContact].every(function (value) {
    var text = String(value || '').trim();
    return text !== '' && text.toLowerCase() !== 'to be set';
  });
}

/** True when the judge briefings are switched on, so the team form must say where code is sent. */
function briefingsEnabled_() {
  return Boolean(PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY'));
}

function applyOpenSettings_(form) {
  form.setCollectEmail(false);
  form.setLimitOneResponsePerUser(false);
  form.setAllowResponseEdits(false);
  form.setShowLinkToRespondAgain(true);
  try {
    form.setRequireLogin(false);
  } catch (err) {
    // Only Workspace forms have this setting.
  }
}

function buildTeamForm_() {
  var form = FormApp.create(EVENT.name + ': team submission');
  form.setDescription(
    teamFormDescription_() + privacyNotice_('score the hackathon and contact the winning team', briefingsEnabled_())
  );
  applyOpenSettings_(form);
  form.setConfirmationMessage('Submission received. The automatic checks are running.');

  form.addTextItem().setTitle(Q.team).setRequired(true).setHelpText('Use exactly the same name every time you submit.');
  form.addMultipleChoiceItem().setTitle(Q.track).setChoiceValues(EVENT.tracks).setRequired(true);
  form.addParagraphTextItem().setTitle(Q.members).setRequired(true).setHelpText('Full names, one per line.');
  form
    .addTextItem()
    .setTitle(Q.repo)
    .setHelpText('For example https://github.com/your-name/your-repo. The repository must be public.')
    .setValidation(
      FormApp.createTextValidation()
        .requireTextContainsPattern('github\\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+')
        .setHelpText('Enter a link to a GitHub repository.')
        .build()
    );
  form
    .addTextItem()
    .setTitle(Q.contract)
    .setHelpText('The address of your deployed contract on Fuji: 0x followed by 40 characters.')
    .setValidation(
      FormApp.createTextValidation()
        .requireTextMatchesPattern(ADDRESS_PATTERN_)
        .setHelpText('Enter a contract address: 0x followed by 40 hexadecimal characters.')
        .build()
    );
  form
    .addParagraphTextItem()
    .setTitle(Q.txs)
    .setHelpText(
      'At least two transactions sent to your contract that change its state, one hash per line. Each hash is 0x followed by 64 characters.'
    );
  form
    .addParagraphTextItem()
    .setTitle(Q.why)
    .setHelpText(
      'In a few sentences: who has the problem, and what does a blockchain add that a normal database would not?'
    );
  form.addTextItem().setTitle(Q.demo).setHelpText('A link to a front end or a short video, if you have one.');
  return form;
}

function buildJudgeForm_() {
  var form = FormApp.create(EVENT.name + ': judges');
  form.setDescription(
    'Score each team once, straight after its demo. Score what you saw working, not the slides.\n\n' +
      'Your scores add up to 50. The other 50 comes from automatic checks of the deployment, the transactions and the repository.' +
      privacyNotice_("record the judges' scores")
  );
  applyOpenSettings_(form);
  form.setConfirmationMessage('Score saved. Use the link below to score the next team.');

  form.addTextItem().setTitle(J.judge).setRequired(true);
  var teamItem = form.addListItem().setTitle(J.team).setChoiceValues([NO_TEAMS]).setRequired(true);
  addScoreItem_(
    form,
    J.demo,
    20,
    'Did the team run the required workflow for its track live, with real transactions on Fuji?'
  );
  addScoreItem_(
    form,
    J.useful,
    20,
    'Is the user problem clear and real, and is the case for using a blockchain convincing?'
  );
  addScoreItem_(form, J.technical, 5, 'Does the contract stop unauthorised actions, and is the code tidy and tested?');
  addScoreItem_(form, J.potential, 5, 'Does it stand out, and is there a sensible next milestone?');
  form.addParagraphTextItem().setTitle(J.comments);
  return { form: form, teamItemId: teamItem.getId() };
}

function addScoreItem_(form, title, max, help) {
  form
    .addTextItem()
    .setTitle(title)
    .setRequired(true)
    .setHelpText(help)
    .setValidation(
      FormApp.createTextValidation()
        .requireNumberBetween(0, max)
        .setHelpText('Enter a number from 0 to ' + max + '.')
        .build()
    );
}

function buildPayoutForm_() {
  var address = FormApp.createTextValidation()
    .requireTextMatchesPattern(ADDRESS_PATTERN_)
    .setHelpText('Enter a wallet address: 0x followed by 40 characters, 42 in total.')
    .build();
  var form = FormApp.create(EVENT.name + ': prize payout details');
  form.setDescription(
    'This form is for prize winners only. Every member of a winning team fills it in once, with their own wallet address; each member is paid their own share.\n\n' +
      'Give the public address of the wallet your share should be paid to, on the Avalanche C-Chain. It starts with 0x and is 42 characters long.\n\n' +
      'Never send a private key or a recovery phrase to anyone. This form does not ask for one, and nobody from the organising team will.\n\n' +
      'A payment to a wrong address cannot be reversed, so copy the address from your wallet and check it character by character.' +
      privacyNotice_('pay the prize to the right wallet')
  );
  applyOpenSettings_(form);
  form.setConfirmationMessage('Received. The organisers will confirm the address with you before any payment is made.');
  form
    .addTextItem()
    .setTitle('Team name')
    .setRequired(true)
    .setHelpText('Exactly as you entered it on the submission form.');
  form.addTextItem().setTitle('Your full name').setRequired(true);
  form
    .addTextItem()
    .setTitle('Your email address')
    .setRequired(true)
    .setValidation(emailValidation_())
    .setHelpText('The organisers use this to confirm the address with you.');
  form
    .addTextItem()
    .setTitle('Avalanche C-Chain wallet address')
    .setRequired(true)
    .setValidation(address)
    .setHelpText('Copy it from your wallet. Do not type it by hand.');
  form
    .addTextItem()
    .setTitle('The same wallet address again')
    .setRequired(true)
    .setValidation(address)
    .setHelpText('Paste it a second time, so a copying mistake can be caught.');
  form
    .addCheckboxItem()
    .setTitle('Please confirm all three')
    .setRequired(true)
    .setChoiceValues([
      'This is the public address of a wallet I control',
      'I have checked the address character by character',
      'This address is for my own share of the prize',
    ])
    .setValidation(
      FormApp.createCheckboxValidation().requireSelectExactly(3).setHelpText('Tick all three to continue.').build()
    );
  form.addParagraphTextItem().setTitle('Anything the organisers should know (optional)');
  return form;
}

function buildBuilderHubForm_() {
  var form = FormApp.create(EVENT.name + ': Avalanche Builder Hub sign-up');
  form.setDescription(
    'Every participant fills this in once, to confirm an Avalanche Builder Hub account.\n\n' +
      'If you do not have an account yet, create one at https://build.avax.network first.\n\n' +
      'For the proof questions, sign in and open your profile page: https://build.avax.network/profile' +
      privacyNotice_('report how many participants joined the Avalanche Builder Hub')
  );
  applyOpenSettings_(form);
  form.setConfirmationMessage('Received. Thank you.');
  form.addTextItem().setTitle('Your full name').setRequired(true);
  form
    .addTextItem()
    .setTitle('Team name')
    .setRequired(true)
    .setHelpText('Exactly as on the submission form. If you are not in a team, write None.');
  form
    .addTextItem()
    .setTitle('Email address on your Builder Hub account')
    .setRequired(true)
    .setValidation(emailValidation_())
    .setHelpText('It is shown under your name on the profile page.');
  form
    .addMultipleChoiceItem()
    .setTitle('When did you create your Builder Hub account?')
    .setRequired(true)
    .setChoiceValues(['Today, at this hackathon', 'I already had one before today', 'I have not created one yet']);
  form.addTextItem().setTitle('Name shown on your Builder Hub profile page').setRequired(true);
  form
    .addTextItem()
    .setTitle('Profile completion shown on that page')
    .setHelpText('The percentage next to the word Profile, for example 40%.');
  return form;
}

function emailValidation_() {
  return FormApp.createTextValidation().requireTextIsEmail().setHelpText('Enter an email address.').build();
}

/** Answers of one form response, keyed by question title. */
function responseAnswers_(response) {
  var out = {};
  response.getItemResponses().forEach(function (item) {
    out[item.getItem().getTitle()] = item.getResponse();
  });
  return out;
}

/** The latest on-time response per team, in order of each team's first response. */
function latestTeamResponses_() {
  var formId = PropertiesService.getScriptProperties().getProperty('TEAM_FORM_ID');
  var latest = {};
  var order = [];
  FormApp.openById(formId)
    .getResponses()
    .forEach(function (response) {
      var answers = responseAnswers_(response);
      var key = teamKey_(answers[Q.team]);
      if (!key || isLate_(response.getTimestamp(), EVENT.cutoffIso)) return;
      if (!latest[key]) order.push(key);
      latest[key] = { answers: answers, when: response.getTimestamp() };
    });
  return order.map(function (key) {
    return latest[key];
  });
}
