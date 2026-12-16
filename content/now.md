<!-- tabs -->
## habits

<!-- habits -->

## project 1

**SPAR project: Conservatively evaluating collusion in untrusted monitoring**

A widely-used safety technique in frontier labs is having one untrusted model monitor the outputs of another. We might worry that the two are *colluding*, or in cahoots, and that the monitor will simply let the model it's monitoring do whatever bad things it wants (e.g. write some dangerous code). To combat this, researchers feed the monitor a bunch of fake bad outputs, called *honeypots* - hopefully if the monitor flags these, then it is being a good monitor. But what if the monitor could tell the difference between honeypots and real bad outputs from the model it's in cahoots with? Then it could selectively flag only the former group, and only pretend to be a good monitor. 

We're trying to create a pipeline to conservatively evaluate these capabilities in frontier models, interfacing with [Redwood Research](https://www.redwoodresearch.org/). Hopefully our tests can be incorporated into future safety evaluations which labs should have to pass before releasing new models. 

I'm currently investigating this as a SPAR research fellow, mentored by Morgan Sinclaire, alongside Deeksha Vaidyanathan, Neelasha Sudarshan, Jędrzej Kolbert, and Julia Rezvani. My role has mostly been ideating new experiments, being careful about the interpretations of results, leading the midterm and final reports/writeups/papers, and running some experiments.

## project 2

**Final project: Does RLVR harden attention?**

Math and code are very symbolic domains, and they are also the domains LLMs are now best at - mostly because we have trained them very hard at this, through reinforcement learning with verifiable rewards (RLVR). 

Has this made models internally more symbolic/discrete, on the algorithmic level? One way to measure internal discreteness is via a transformer's attention: does each node pay attention to a few others, or spread its attention more diffusely and continuously across many? The former is *hard attention*, and means that models are more discrete. Discreteness is good because it makes for more interpretable models, and models which are more predictable out-of-distribution. 

As a final project for my *Symbols, Vectors, and Probabilities* class, I'm investigating whether RLVR has hardened attention in frontier models. 

An additional benefit to this project is in forecasting: perhaps the most important question for predicting future capability increases is whether prowess at symbolic domains like math and programming will generalize to less symbolic domains. If RLVR is underlyingly making models more symbolic, this would provide some evidence that RLVR might not work as well on non-symbolic domains. 

## project 3

**Independent study: Fisherian selector training**

LLMs with harder attention (see previous project) will be more interpretable and therefore safer. However, hardening attention makes it difficult to train LLMs, by creating fitness basins too steep to escape from. 

One strategy biological evolution employs for escaping steep fitness basins is *sexual selection*: mate choice can 'overpower' fitness and lead to larger feasible jumps across the fitness landscape. 

This project attempts to prototype a different form of reinforcement learning, modeled on sexual selection: a selector model is trained along the base model during RL, giving input into which base models should be reinforced (alongside input from fitness on the RL task), and updating after a few generations depending on which selected models' descendants performed best. This allows the selector model to build up - almost in a meta-learning sense - a good feel for which gradient updates will eventually lead to better outcomes, even if the direct updates themselves reduce fitness. 

Hopefully this will allow populations to more easily cross fitness valleys, thereby making hard-attention models more trainable and feasible to implement. Furthermore, model developers could potentially imbue their selector models with arbitrary preferences which persist through RL on different tasks, allowing earlier training to more robustly persist through later training - e.g., allowing alignment training to persist through capabilities training (strengthening an effect which to some degree already happens). 

I plan to investigate this in an independent study with Professor Tom McCoy in Spring 2027, and have started doing preliminary experiments.

## uncertainties

**Main uncertainty right now: what kind of "technical person in DC" should I be?**

I think getting a pause soon is incredibly important, but I have much more technical experience than political experience. I think it's heuristically great to be in (or at least adjacent to) DC, and at the recent AI Horizons Forum I talked with a lot of DC people. 

But although I now have a much better handle on the layout of the space, I'm still not totally sure which roles I could have the most impact in, between advocacy organizations, policy research organizations, and Congressional staffing positions. I'm leaning towards the first category, but would still appreciate advice on the relative merits of each. 

My current plan for winter break and next semester is the following:
- finish up a few technical projects I think could have impact
- learn as much as I can about AI policy and law: read the bills, learn about getting bills written and passed generally, learn about current Congressional offices, executive agencies, and political actors/agendas
- write up the questions and takeaways from the above on my substack and sometimes on LessWrong; generally try to have a wider audience than I currently aim for
- explore a few threat modeling areas in great depth: specifically I'm currently interested in specific performance metrics which should trigger off-switches and different types of bans, plus superhuman persuasion's potential influence on democracy
- apply to some roles: currently I am definitely applying to CivAI (hoping they open a DC office or let me work from there from at least the fall onwards). Probably will also apply to MATS in DC, a late GovAI fellowship, and possibly some other organizations like ACS, Encode, RAND, IAPS, IFP, etc.
- generally spend a good amount of time in DC going to events and meeting people
- continue pilling soon-to-be staffers and journalists at Yale

If you have thoughts about other roles or what I should be doing this spring I'd love to hear them!
<!-- /tabs -->

- Attending the AI Horizons Forum.
- Writing a substack post every day for a month.
- Running workshops for pre-staffers and pre-journalists with Yale AI Alignment.
- Watching *Avatar: Seven Havens* (it's actually pretty good).
- Dancing to *Luther* with AR, DW, NS, MG, and KW. 
- Listening to Zulu jazz from TS. 
- Learning the Lord of the Rings card game from AL. 

**Last updated:** 12/12/26. 

**Locations I'll be at in the next 3 months:** New Haven, NYC, the Bay, Oxford.
