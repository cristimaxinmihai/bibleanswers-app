def C(title, sum, themes, keys, qs):
    return dict(title=title, sum=sum, themes=themes, keys=keys, qs=qs)

FIRST_THESS = {
1: C("A Model Church", "Paul thanks God for the Thessalonians' work of faith, labor of love and patience of hope. The gospel came to them in power, and they turned from idols to serve the living God and wait for his Son from heaven. Their faith became an example to believers everywhere.",
     ["Faith, love and hope", "The gospel in power", "Turning from idols", "Waiting for Jesus"], [3, 5, 9, 10],
     ["What does 'work of faith, labour of love' mean?", "How can my faith be an example to others?", "What does it mean to wait for God's Son from heaven?"]),
2: C("Paul's Ministry Among Them", "Paul reminds them how he preached boldly despite opposition, not to please men but God. He was gentle among them like a nursing mother and worked night and day so he would not be a burden. He thanks God that they received his message as the word of God.",
     ["Pleasing God, not men", "Gentle and sincere ministry", "Working to serve", "Receiving God's word"], [4, 7, 8, 13],
     ["How can I serve others gently like Paul?", "What does it mean to please God rather than men?", "How does God's word work in those who believe?"]),
3: C("Timothy's Good Report", "Unable to wait any longer, Paul sent Timothy to strengthen them in their afflictions. Timothy returned with good news of their faith and love, which comforted Paul in his own distress. He prays that the Lord would make them increase and abound in love.",
     ["Encouragement in affliction", "Standing fast in the Lord", "Joy over others' faith", "Growing in love"], [3, 8, 12, 13],
     ["How can I encourage someone going through trials?", "What does it mean to stand fast in the Lord?", "How can God make my love increase?"]),
4: C("Holy Living and the Coming of the Lord", "Paul urges them to live holy lives, abstain from fornication, love one another and work quietly with their own hands. He comforts them about believers who have died: the Lord himself will descend from heaven, the dead in Christ will rise first, and we will be caught up to meet him.",
     ["Holiness and purity", "A quiet, working life", "Hope for those who died", "The Lord's return"], [3, 11, 13, 16, 17, 18],
     ["What happens to Christians who die, according to 1 Thessalonians 4?", "What does it mean to be caught up to meet the Lord?", "What is God's will according to 1 Thessalonians 4:3?"]),
5: C("Children of the Day", "The day of the Lord will come like a thief in the night, but believers are children of light and should stay watchful and sober. Paul ends with short commands: rejoice evermore, pray without ceasing, in everything give thanks, quench not the Spirit, and hold fast to what is good.",
     ["The day of the Lord", "Watchful and sober", "Pray without ceasing", "Give thanks in everything"], [2, 5, 16, 17, 18, 21],
     ["What does 'pray without ceasing' mean in real life?", "How can I give thanks in everything?", "What does 'the day of the Lord cometh as a thief' mean?"]),
}
SECOND_THESS = {
1: C("Comfort in Persecution", "Paul thanks God for their growing faith and love under persecution. God is just and will repay those who trouble them when the Lord Jesus is revealed from heaven. He prays that God would count them worthy of their calling and that the name of Jesus would be glorified in them.",
     ["Growing faith under pressure", "God's justice", "The revelation of Jesus", "Worthy of the calling"], [3, 4, 7, 11],
     ["How does God see believers who are persecuted?", "Will God judge those who hurt his people?", "What does it mean to be counted worthy of God's calling?"]),
2: C("The Man of Sin", "Some were troubled, thinking the day of the Lord had already come. Paul says that day will not come until a falling away happens and the man of sin is revealed, whom the Lord will destroy. He urges them to stand fast and hold the teachings they received.",
     ["Not being shaken", "The falling away", "The man of sin", "Standing fast in the truth"], [2, 3, 13, 15, 16],
     ["Who is the man of sin in 2 Thessalonians 2?", "What is the falling away before Christ returns?", "How do I stand fast in the faith?"]),
3: C("Do Not Be Weary in Well Doing", "Paul asks for prayer that the word of the Lord would spread. He warns against idleness: if anyone will not work, neither should he eat. Believers should work quietly, not grow weary in doing good, and admonish the disobedient as brothers, not enemies.",
     ["Prayer for the gospel", "The Lord is faithful", "Work and idleness", "Not weary in well doing"], [3, 10, 13, 16],
     ["What does 'if any would not work, neither should he eat' mean?", "How do I not grow weary in doing good?", "How is the Lord faithful to keep us from evil?"]),
}
SECOND_TIM = {
1: C("Not Ashamed of the Gospel", "From prison, Paul encourages Timothy to stir up the gift of God. God has not given us a spirit of fear but of power, love and a sound mind. Timothy should not be ashamed of the testimony of the Lord, because Paul knows whom he has believed and that God is able to keep what he has committed to him.",
     ["Stirring up God's gift", "Not a spirit of fear", "Not ashamed", "Guarding the good deposit"], [6, 7, 8, 9, 12],
     ["What does 2 Timothy 1:7 say about fear?", "What does it mean to stir up the gift of God?", "What does 'I know whom I have believed' mean?"]),
2: C("A Good Soldier of Jesus Christ", "Paul tells Timothy to be strong in grace, endure hardship like a good soldier, and rightly divide the word of truth. He should flee youthful lusts and avoid foolish arguments, being gentle and patient with those who oppose him, so God may lead them to repentance.",
     ["Strength in grace", "Enduring hardship", "Rightly dividing the word", "Gentleness with opponents"], [3, 13, 15, 22, 24],
     ["What does 'rightly dividing the word of truth' mean?", "How do I endure hardship as a good soldier of Christ?", "What does 'if we believe not, yet he abideth faithful' mean?"]),
3: C("Perilous Times and the Scriptures", "In the last days perilous times will come, with people lovers of themselves and of pleasure more than of God, having a form of godliness but denying its power. Timothy should continue in what he learned, because all Scripture is given by inspiration of God and makes the man of God complete.",
     ["The last days", "A form of godliness", "Persecution of the godly", "All Scripture inspired by God"], [1, 5, 12, 16, 17],
     ["What does 'all scripture is given by inspiration of God' mean?", "What are the signs of the last days in 2 Timothy 3?", "What is a form of godliness without power?"]),
4: C("I Have Fought a Good Fight", "Paul charges Timothy to preach the word in season and out of season, because people will turn to teachers who tell them what they want to hear. Facing death, Paul says, 'I have fought a good fight, I have finished my course, I have kept the faith,' and looks to the crown of righteousness.",
     ["Preach the word", "Itching ears", "Finishing well", "The crown of righteousness"], [2, 3, 7, 8, 17, 18],
     ["What does 'I have fought a good fight' mean for my life?", "What does 'in season, out of season' mean?", "What is the crown of righteousness?"]),
}
TITUS = {
1: C("Qualifications for Elders", "Paul left Titus in Crete to set things in order and appoint elders. An elder must be blameless, faithful in marriage, hospitable, self-controlled and holding fast the faithful word. Paul warns against deceivers who profess to know God but deny him by their works.",
     ["God who cannot lie", "Qualified leaders", "Holding to sound doctrine", "Faith shown in works"], [2, 7, 9, 16],
     ["What are the qualifications for church elders in Titus 1?", "What does it mean that God cannot lie?", "How can people deny God by their works?"]),
2: C("Sound Doctrine for Every Age", "Paul tells Titus how older men, older women, younger women, young men and servants should live so the word of God is not blasphemed. The grace of God has appeared, teaching us to deny ungodliness and live soberly while we look for the glorious appearing of Jesus Christ.",
     ["Godly living in every stage of life", "Being an example", "Grace that teaches", "The blessed hope"], [7, 11, 12, 13, 14],
     ["What does it mean that grace teaches us?", "What is the blessed hope in Titus 2:13?", "What does Titus 2 say to older and younger women?"]),
3: C("Saved by His Mercy", "Believers should be subject to authorities, ready for every good work and gentle to all. Once we were foolish and disobedient, but God saved us not by works of righteousness we had done but according to his mercy, by the washing of regeneration and renewing of the Holy Ghost.",
     ["Good citizenship", "Who we once were", "Saved by mercy, not works", "Maintaining good works"], [1, 3, 5, 7, 8],
     ["What does 'not by works of righteousness' mean in Titus 3:5?", "What is the washing of regeneration?", "How should Christians treat authorities?"]),
}
PHILEMON = {
1: C("A Plea for Onesimus", "Paul writes to Philemon about Onesimus, a runaway servant who became a believer through Paul in prison. Paul asks Philemon to receive him back no longer as a servant but as a beloved brother, and offers to pay anything Onesimus owes. It is a picture of forgiveness and reconciliation in Christ.",
     ["Love and refreshment", "Forgiveness", "A brother, not a servant", "Paying another's debt"], [6, 7, 15, 16, 18],
     ["What is the story of Onesimus and Philemon?", "What does Philemon teach about forgiveness?", "How is Paul's offer like what Christ did for us?"]),
}
SECOND_JOHN = {
1: C("Walk in Truth and Love", "John writes to the elect lady and her children, rejoicing that they walk in truth. He reminds them of the commandment to love one another and warns against deceivers who do not confess that Jesus Christ came in the flesh. They should not welcome those who bring false teaching.",
     ["Walking in truth", "Love one another", "Beware of deceivers", "Abiding in the teaching of Christ"], [4, 5, 6, 9],
     ["What does it mean to walk in truth?", "How do I recognize false teachers according to 2 John?", "What does 2 John say about love?"]),
}
THIRD_JOHN = {
1: C("Faithful Hospitality", "John writes to Gaius, praying that he prospers and is in health as his soul prospers. He praises Gaius for welcoming traveling teachers and rebukes Diotrephes, who loves to have the preeminence. He urges Gaius to follow what is good, not what is evil.",
     ["Walking in the truth", "Hospitality to believers", "Pride of Diotrephes", "Imitate what is good"], [2, 4, 8, 11],
     ["What does 3 John 2 mean by 'prosper and be in health'?", "Why is hospitality important for Christians?", "What can we learn from Diotrephes?"]),
}
JUDE = {
1: C("Contend for the Faith", "Jude urges believers to earnestly contend for the faith once delivered to the saints, because ungodly men have crept in, turning grace into an excuse for sin. He reminds them of past judgments, tells them to build themselves up and keep themselves in God's love, and ends with praise to him who is able to keep them from falling.",
     ["Contending for the faith", "False teachers", "Keeping yourself in God's love", "God keeps us from falling"], [3, 4, 20, 21, 24, 25],
     ["What does it mean to contend for the faith?", "What does Jude 24 mean by 'able to keep you from falling'?", "How do I build myself up in my faith?"]),
}
RUTH = {
1: C("Naomi and Ruth Return", "During a famine Naomi's family moves to Moab, where her husband and two sons die. Naomi decides to return to Bethlehem. Her daughter-in-law Ruth refuses to leave her, saying, 'Whither thou goest, I will go; thy people shall be my people, and thy God my God.'",
     ["Loss and grief", "Loyal love", "Choosing God's people", "Returning home"], [16, 17, 20, 21],
     ["What does 'whither thou goest, I will go' mean?", "Why did Ruth stay with Naomi?", "How did Naomi deal with bitterness and loss?"]),
2: C("Ruth Gleans in Boaz's Field", "Ruth gleans grain in the field of Boaz, a relative of Naomi's husband. Boaz shows her kindness, protects her and lets her gather extra grain, because he has heard of her loyalty to Naomi. Naomi recognizes God's kindness in leading Ruth to Boaz.",
     ["Hard work and humility", "Kindness of Boaz", "Refuge under God's wings", "God's quiet providence"], [10, 12, 20],
     ["What does Ruth 2:12 mean by 'under whose wings thou art come to trust'?", "How did God guide Ruth to Boaz?", "What can I learn from Boaz's kindness?"]),
3: C("Ruth at the Threshing Floor", "Naomi instructs Ruth to go to Boaz at the threshing floor and ask him to spread his covering over her, asking him to act as kinsman-redeemer. Boaz praises her virtue and promises to redeem her if the nearer relative will not.",
     ["Seeking rest and security", "The kinsman-redeemer", "A virtuous woman", "Waiting on God"], [9, 11, 18],
     ["What is a kinsman-redeemer in Ruth 3?", "Why did Ruth go to Boaz at the threshing floor?", "What does Ruth teach about waiting?"]),
4: C("Boaz Redeems Ruth", "At the city gate Boaz arranges to redeem Naomi's land and marry Ruth. They have a son, Obed, and the women praise God for giving Naomi a redeemer. Obed becomes the grandfather of King David, placing Ruth in the family line of the Messiah.",
     ["Redemption", "God restores", "From emptiness to fullness", "The line of David"], [10, 13, 14, 17],
     ["How does Boaz picture Jesus as redeemer?", "Why is Ruth in the family line of David and Jesus?", "How did God restore Naomi?"]),
}
JONAH = {
1: C("Jonah Runs from God", "God tells Jonah to preach against Nineveh, but Jonah flees by ship to Tarshish. God sends a great storm. Jonah admits he is the cause, and the sailors throw him overboard. The sea becomes calm, and God prepares a great fish to swallow Jonah.",
     ["Running from God", "God pursues", "Consequences of disobedience", "God's control of nature"], [2, 3, 9, 12, 17],
     ["Why did Jonah run from God?", "Can anyone really flee from God's presence?", "What does Jonah 1 teach about disobedience?"]),
2: C("Jonah's Prayer from the Fish", "From inside the fish, Jonah prays. He describes sinking into the depths and crying to God in his distress, and God heard him. He promises to sacrifice with thanksgiving and declares that salvation is of the Lord. God speaks to the fish, and it vomits Jonah onto dry land.",
     ["Prayer in distress", "God hears", "Salvation is of the Lord", "A second chance"], [2, 7, 9, 10],
     ["What can I learn from Jonah's prayer?", "What does 'salvation is of the LORD' mean?", "Does God hear us even when we've disobeyed?"]),
3: C("Nineveh Repents", "God speaks to Jonah a second time, and this time he goes to Nineveh and preaches that the city will be overthrown in forty days. The people believe God, fast and put on sackcloth, from the king down. God sees their repentance and spares the city.",
     ["The second chance", "Preaching repentance", "A whole city turns", "God's mercy"], [1, 4, 5, 10],
     ["Why did God give Jonah a second chance?", "Why did the people of Nineveh repent so quickly?", "Does God change his mind when people repent?"]),
4: C("Jonah's Anger and God's Compassion", "Jonah is angry that God spared Nineveh, because he knew God was gracious and merciful. God prepares a gourd to shade him, then a worm to kill it. When Jonah grieves the plant, God asks whether he should not have pity on a great city full of people who cannot discern their right hand from their left.",
     ["Anger at God's mercy", "God is gracious and merciful", "Caring about the wrong things", "God's compassion for all"], [2, 4, 10, 11],
     ["Why was Jonah angry that God spared Nineveh?", "What does the gourd teach Jonah?", "What does Jonah 4 show about God's compassion?"]),
}
