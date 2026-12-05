@must-fail
Feature: Assertions on cards and chats that must fail
  Each scenario asserts something that is not true on the demo site, at its last step.

  Scenario: An expanded card is not collapsed
    Fails with: Expected the "Sales" card to be collapsed, but it is expanded
    Given I am on "/index.html"
    Then the "Sales" card should be collapsed

  Scenario: A card that is not maximized
    Fails with: Expected the "Sales" card to be maximized, but it is expanded
    Given I am on "/index.html"
    Then the "Sales" card should be maximized

  Scenario: A card without tools
    Fails with: Could not collapse the "Notes" card: it has no collapse tool.
    Given I am on "/cards.html"
    When I collapse the "Notes" card

  Scenario: A card that does not exist
    Fails with: Expected a card "Tides" on the page, but there is none.
    Given I am on "/cards.html"
    When I remove the "Tides" card

  Scenario: A card that is shown
    Fails with: Expected the "Wind" card not to be shown, but it is expanded
    Given I am on "/cards.html"
    Then the "Wind" card should not be shown

  Scenario: A removed card is not shown
    Fails with: Expected the "Rainfall" card to be shown, but
    Given I am on "/cards.html"
    When I remove the "Rainfall" card
    Then the "Rainfall" card should be shown

  Scenario: A text a collapsed card does not show
    Fails with: Expected the "Visitors" card to show "9,310", but
    Given I am on "/index.html"
    Then the "Visitors" card should show "9,310"

  Scenario: Hidden contacts are not shown
    Fails with: Expected the contacts of the "Team chat" chat to be shown, but they are hidden
    Given I am on "/chat.html"
    Then the contacts of the "Team chat" chat should be shown

  Scenario: Shown contacts are not hidden
    Fails with: Expected the contacts of the "Team chat" chat to be hidden, but they are shown
    Given I am on "/chat.html"
    When I open the contacts of the "Team chat" chat
    Then the contacts of the "Team chat" chat should be hidden

  Scenario: A chat that does not exist
    Fails with: Expected a chat "Support" on the page, but there is none.
    Given I am on "/chat.html"
    When I open the contacts of the "Support" chat
